// api/briefing.ts — recebe o briefing de clientes (/briefing).
//
// Duas etapas, para os arquivos não passarem pela Vercel (limite de 4,5 MB por requisição):
//   1) { acao: "arquivos", arquivos: [{ nome, tipo, tamanho, logo }] }
//        → gera o id do envio e URLs assinadas para o navegador mandar cada arquivo direto ao Storage.
//   2) { acao: "enviar", id, dados, arquivos: [{ path, nome, tipo, tamanho, logo }] }
//        → grava a resposta em public.briefings e avisa no Telegram.
// Tabela e bucket: supabase/briefing.sql. Só a service_role grava; só o admin lê (RLS).
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { randomUUID } from "crypto";
import { hashDoIp, ipDaRequisicao, passouDoLimite } from "./_limite.js";

const SB_URL = (process.env.SUPABASE_URL ?? "").trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_KEY ?? "";
const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? "";
const TG_CHAT = process.env.TELEGRAM_CHAT_ID ?? "";
const ADMIN_URL = (process.env.ADMIN_URL ?? "https://weliton-dev.vercel.app/admin").replace(/\/admin\/?$/, "/admin-briefing");
const BUCKET = "briefings";

const sbHeaders: Record<string, string> = SB_KEY.startsWith("sb_")
  ? { apikey: SB_KEY, "Content-Type": "application/json" }
  : { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_ARQUIVOS = 6; // 1 logomarca + 5 outros
const CAMPOS_OUTRO = ["tipos", "estilos", "identidade", "textos", "imagens", "prazo", "orcamento"] as const;
const EXT_OK = /\.(png|jpe?g|webp|svg|gif|pdf|zip|ai|eps|psd|docx?|txt)$/i;

function hostPermitido(host: string): boolean {
  if (host === "weliton-dev.vercel.app" || host === "localhost") return true;
  return /^weliton-dev(-[a-z0-9-]+)?\.vercel\.app$/.test(host);
}

const txt = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const lista = (v: unknown, max = 10) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, max).map((x) => (x as string).slice(0, 80)) : []);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Nome de arquivo seguro para o Storage (sem acento, espaço ou barra). */
function nomeSeguro(nome: string): string {
  const base = nome.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").replace(/^[-.]+/, "");
  return (base || "arquivo").slice(-80);
}

/** Limpa as respostas: só os campos conhecidos, com tamanho máximo. */
function limparDados(d: any) {
  const refs = Array.isArray(d?.referencias) ? d.referencias.slice(0, 3) : [];
  return {
    nome: txt(d?.nome, 120), email: txt(d?.email, 160), whatsapp: txt(d?.whatsapp, 40), empresa: txt(d?.empresa, 160),
    siteAtual: txt(d?.siteAtual, 300),
    tipos: lista(d?.tipos), objetivo: txt(d?.objetivo),
    publico: txt(d?.publico), problema: txt(d?.problema), concorrentes: txt(d?.concorrentes, 1000),
    referencias: refs.map((r: any) => ({ url: txt(r?.url, 300), gostou: txt(r?.gostou, 1000) })),
    naoGosta: txt(d?.naoGosta),
    identidade: txt(d?.identidade, 60), cores: txt(d?.cores, 500), coresEvitar: txt(d?.coresEvitar, 500), estilos: lista(d?.estilos),
    essenciais: txt(d?.essenciais), desejaveis: txt(d?.desejaveis),
    textos: txt(d?.textos, 60), imagens: txt(d?.imagens, 60),
    prazo: txt(d?.prazo, 60), orcamento: txt(d?.orcamento, 60), aprovador: txt(d?.aprovador, 300),
    observacoes: txt(d?.observacoes, 3000),
    outros: Object.fromEntries(
      CAMPOS_OUTRO.map((k) => [k, txt(d?.outros?.[k], 300)]).filter(([, v]) => v),
    ),
  };
}

async function avisarTelegram(id: string, d: ReturnType<typeof limparDados>, nArquivos: number) {
  if (!TG_TOKEN || !TG_CHAT) return;
  const linhas = [
    "📝 <b>Novo briefing recebido</b>",
    `👤 ${esc(d.nome)}${d.empresa ? ` · ${esc(d.empresa)}` : ""}`,
    `✉️ ${esc(d.email)}${d.whatsapp ? ` · 📱 ${esc(d.whatsapp)}` : ""}`,
    d.tipos.length ? `🧩 ${esc(d.tipos.join(", "))}` : "",
    d.orcamento ? `💰 ${esc(d.orcamento)}` : "",
    d.prazo ? `⏱️ ${esc(d.prazo)}` : "",
    nArquivos ? `📎 ${nArquivos} arquivo(s)` : "",
    "",
    `<a href="${ADMIN_URL}?id=${id}">Abrir no painel</a>`,
  ].filter((x) => x !== "");
  try {
    await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT, text: linhas.join("\n"), parse_mode: "HTML", disable_web_page_preview: true }),
    });
  } catch {
    console.error("[briefing] falha ao avisar no Telegram");
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, erro: "Método não permitido." });

  const origem = (req.headers.origin as string) || (req.headers.referer as string) || "";
  let host = "";
  try { host = new URL(origem).hostname; } catch {}
  if (!hostPermitido(host)) return res.status(403).json({ ok: false, erro: "Origem não permitida." });
  if (!SB_URL || !SB_KEY) return res.status(500).json({ ok: false, erro: "Servidor sem configuração do banco." });

  let body: any;
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; } catch { body = null; }
  if (!body || typeof body !== "object") return res.status(400).json({ ok: false, erro: "Requisição inválida." });

  const ipHash = hashDoIp(ipDaRequisicao(req));

  try {
    /* ── Etapa 1: URLs assinadas para os arquivos ── */
    if (body.acao === "arquivos") {
      if (await passouDoLimite(`briefing-arq:${ipHash}`, 10, 3600)) return res.status(429).json({ ok: false, erro: "Muitas tentativas. Tente de novo mais tarde." });
      const pedidos = Array.isArray(body.arquivos) ? body.arquivos : [];
      if (!pedidos.length || pedidos.length > MAX_ARQUIVOS) return res.status(400).json({ ok: false, erro: "Quantidade de arquivos inválida." });

      const id = randomUUID();
      const saida: { path: string; url: string }[] = [];
      for (let i = 0; i < pedidos.length; i++) {
        const p = pedidos[i];
        const nome = txt(p?.nome, 200);
        const tamanho = Number(p?.tamanho);
        if (!nome || !EXT_OK.test(nome)) return res.status(400).json({ ok: false, erro: `Tipo de arquivo não aceito: ${nome || "sem nome"}` });
        if (!Number.isFinite(tamanho) || tamanho <= 0 || tamanho > MAX_BYTES) return res.status(400).json({ ok: false, erro: `Arquivo acima de 10 MB: ${nome}` });

        const path = `${id}/${p?.logo ? "logo" : String(i + 1).padStart(2, "0")}-${nomeSeguro(nome)}`;
        const r = await fetch(`${SB_URL}/storage/v1/object/upload/sign/${BUCKET}/${path}`, { method: "POST", headers: sbHeaders, body: "{}" });
        if (!r.ok) {
          console.error("[briefing] Storage recusou URL assinada", r.status, (await r.text()).slice(0, 200));
          return res.status(502).json({ ok: false, erro: "Não foi possível preparar o envio dos arquivos." });
        }
        const j: any = await r.json();
        saida.push({ path, url: `${SB_URL}/storage/v1${j.url}` });
      }
      return res.status(200).json({ ok: true, id, arquivos: saida });
    }

    /* ── Etapa 2: gravar o briefing ── */
    if (body.acao === "enviar") {
      if (txt(body.site_extra)) return res.status(200).json({ ok: true }); // armadilha anti-robô
      if (await passouDoLimite(`briefing:${ipHash}`, 5, 3600)) return res.status(429).json({ ok: false, erro: "Muitos envios. Tente de novo mais tarde." });

      const d = limparDados(body.dados);
      if (d.nome.length < 2) return res.status(400).json({ ok: false, erro: "Informe seu nome." });
      if (!EMAIL_RE.test(d.email)) return res.status(400).json({ ok: false, erro: "Informe um e-mail válido." });
      if (!d.objetivo) return res.status(400).json({ ok: false, erro: "Conte o objetivo do projeto." });

      const id = typeof body.id === "string" && UUID_RE.test(body.id) ? body.id : randomUUID();
      const arquivos = (Array.isArray(body.arquivos) ? body.arquivos : [])
        .slice(0, MAX_ARQUIVOS)
        .filter((a: any) => typeof a?.path === "string" && a.path.startsWith(`${id}/`) && !a.path.includes(".."))
        .map((a: any) => ({ path: a.path.slice(0, 200), nome: txt(a.nome, 200), tipo: txt(a.tipo, 100), tamanho: Number(a.tamanho) || 0, logo: !!a.logo }));

      const r = await fetch(`${SB_URL}/rest/v1/briefings`, {
        method: "POST",
        headers: { ...sbHeaders, Prefer: "return=minimal" },
        body: JSON.stringify({ id, nome: d.nome, email: d.email, empresa: d.empresa || null, dados: d, arquivos }),
      });
      if (!r.ok) {
        console.error("[briefing] Supabase recusou", r.status, (await r.text()).slice(0, 200));
        return res.status(502).json({ ok: false, erro: "Não foi possível salvar agora. Tente de novo em instantes." });
      }
      await avisarTelegram(id, d, arquivos.length);
      return res.status(200).json({ ok: true, id });
    }

    return res.status(400).json({ ok: false, erro: "Ação desconhecida." });
  } catch (e) {
    console.error("[briefing] erro", e);
    return res.status(500).json({ ok: false, erro: "Erro interno. Tente de novo." });
  }
}
