// api/visitas/resumo.ts — total de visitas reais do portfólio hoje (público, só agregado).
//
// Expõe só números: total de visitas hoje e as origens mais comuns (referrer limpo), sem id de
// aparelho, cidade, IP ou qualquer outro dado individual. O painel completo com detalhe por
// aparelho continua trancado em /admin (api/agent.ts). Usado pela cena do M.A.X na página Sobre.
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { hashDoIp, ipDaRequisicao, passouDoLimite } from "../_limite.js";

export const config = { maxDuration: 15 };

const SB_URL = (process.env.SUPABASE_URL ?? "").trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_KEY ?? "";
const sbHeaders: Record<string, string> = SB_KEY.startsWith("sb_")
  ? { apikey: SB_KEY }
  : { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` };

/** Textos vindos do banco (referrer) são dados não confiáveis: limpa e corta antes de usar. */
const limpa = (s: unknown) => String(s ?? "").replace(/[\u0000-\u001f<>`{}]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);

const STATS_TZ = "America/Fortaleza"; // Teresina/Picos (UTC-3, sem horário de verão)
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: STATS_TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const meiaNoiteHoje = () => Date.parse(dayFmt.format(new Date()) + "T00:00:00-03:00");

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "public, s-maxage=120, stale-while-revalidate=600");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") return res.status(405).json({ success: false, message: "Método não permitido." });

  if (!SB_URL || !SB_KEY) {
    return res.status(200).json({ success: true, visitas: 0, origens: [], indisponivel: true });
  }

  const ip = hashDoIp(ipDaRequisicao(req));
  if (await passouDoLimite(`visitasresumo:min:${ip}`, 20, 60)) {
    return res.status(429).json({ success: false, message: "Muitas consultas. Aguarde um minuto." });
  }

  try {
    const desde = new Date(meiaNoiteHoje()).toISOString();
    const r = await fetch(
      `${SB_URL}/rest/v1/sessions?select=referrer&started_at=gte.${encodeURIComponent(desde)}`,
      { headers: sbHeaders, signal: AbortSignal.timeout(10_000) },
    );
    if (!r.ok) throw new Error(`Supabase respondeu ${r.status}`);
    const linhas = (await r.json()) as { referrer: string | null }[];

    const origens = new Map<string, number>();
    for (const l of linhas) {
      const nome = limpa(l.referrer) || "Direto";
      origens.set(nome, (origens.get(nome) ?? 0) + 1);
    }
    const top = [...origens.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([nome, n]) => ({ nome, n }));

    return res.status(200).json({ success: true, visitas: linhas.length, origens: top });
  } catch (e) {
    console.error("[visitas/resumo] falha:", e instanceof Error ? e.message : "erro");
    return res.status(200).json({ success: true, visitas: 0, origens: [], indisponivel: true });
  }
}
