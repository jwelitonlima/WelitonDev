// src/pages/AdminBriefing.tsx — respostas do briefing de clientes (rota /admin-briefing).
// Mesmo login do painel /admin (Supabase Auth). A segurança está no banco: só o e-mail de
// public.is_espian_admin() lê, altera ou apaga (RLS em public.briefings e no bucket "briefings").

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Link2, Loader2, LogOut, RefreshCw, Trash2 } from "lucide-react";
import { MarcaWeliton } from "@/components/MarcaWeliton";
import { PainelMaxNav } from "@/components/PainelMaxNav";
import { comOutro, resumoBriefing, tamanhoLegivel, type BriefingArquivo, type BriefingDados } from "@/lib/briefing";

const SB_URL = (((import.meta as any).env?.VITE_SUPABASE_URL as string | undefined) ?? "")
  .trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const SB_ANON = (((import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "").trim();

/* ───────────── Autenticação (mesma chave do /admin: entrar num vale para o outro) ───────────── */

type Auth = { access_token: string; refresh_token: string; expires_at: number; email: string };
const AUTH_KEY = "espian_admin_auth";
let auth: Auth | null = null;
try { auth = JSON.parse(localStorage.getItem(AUTH_KEY) || "null"); } catch {}

function saveAuth(a: Auth | null) {
  auth = a;
  try { if (a) localStorage.setItem(AUTH_KEY, JSON.stringify(a)); else localStorage.removeItem(AUTH_KEY); } catch {}
}

async function authCall(grant: "password" | "refresh_token", body: Record<string, string>): Promise<Auth> {
  const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=${grant}`, {
    method: "POST",
    headers: { apikey: SB_ANON, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = String(j.error_description || j.msg || j.message || "");
    throw new Error(/invalid login/i.test(msg) ? "E-mail ou senha incorretos." : msg || "Não foi possível entrar.");
  }
  return {
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expires_at: j.expires_at ?? Math.floor(Date.now() / 1000) + (j.expires_in ?? 3600),
    email: j.user?.email ?? "",
  };
}

async function ensureFresh() {
  if (!auth) throw new Error("Sessão expirada");
  if (auth.expires_at - 60 > Date.now() / 1000) return;
  try { saveAuth(await authCall("refresh_token", { refresh_token: auth.refresh_token })); }
  catch { saveAuth(null); throw new Error("Sessão expirada"); }
}

async function sb<T = any>(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T> {
  await ensureFresh();
  const r = await fetch(`${SB_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: SB_ANON,
      Authorization: `Bearer ${auth!.access_token}`,
      "Content-Type": "application/json",
      ...(init.prefer ? { Prefer: init.prefer } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (r.status === 401) { saveAuth(null); throw new Error("Sessão expirada"); }
  const text = await r.text();
  if (!r.ok) throw new Error(`Erro ${r.status}: ${text.slice(0, 160)}`);
  return (text ? JSON.parse(text) : null) as T;
}

/* ───────────── Tipos ───────────── */

type Status = "novo" | "em_analise" | "proposta" | "fechado" | "arquivado";
type Briefing = { id: string; created_at: string; nome: string; email: string; empresa: string | null; status: Status; dados: BriefingDados; arquivos: BriefingArquivo[] };

const STATUS: Record<Status, string> = { novo: "Novo", em_analise: "Em análise", proposta: "Proposta enviada", fechado: "Fechado", arquivado: "Arquivado" };
const STATUS_COR: Record<Status, string> = {
  novo: "bg-primary text-primary-foreground",
  em_analise: "bg-amber-500/20 text-amber-300",
  proposta: "bg-violet-500/20 text-violet-300",
  fechado: "bg-emerald-500/20 text-emerald-300",
  arquivado: "bg-dark-fg/10 text-dark-fg/50",
};

const dataBR = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

/* ───────────── Login ───────────── */

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { saveAuth(await authCall("password", { email: email.trim(), password })); onDone(); }
    catch (x: any) { setErr(String(x.message || x)); }
    finally { setBusy(false); }
  };
  const input = "mt-2 w-full bg-transparent border-b border-dark-fg/20 pb-2 text-dark-fg focus:outline-none focus:border-primary";
  return (
    <div className="flex min-h-[100svh] items-center justify-center px-5">
      <form onSubmit={submit} className="w-full max-w-sm space-y-6">
        <div>
          <MarcaWeliton className="text-sm font-medium text-dark-fg" />
          <h1 className="mt-6 text-2xl font-semibold text-dark-fg">Painel do M.A.X.</h1>
          <p className="text-sm text-dark-fg/50">Acesso restrito.</p>
        </div>
        <label className="block text-sm text-dark-fg/80">E-mail
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </label>
        <label className="block text-sm text-dark-fg/80">Senha
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </label>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground disabled:opacity-60">{busy ? "Entrando…" : "Entrar"}</button>
      </form>
    </div>
  );
}

/* ───────────── Gerar link para o cliente ───────────── */

function GerarLink() {
  const [nome, setNome] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [copiado, setCopiado] = useState(false);
  const link = useMemo(() => {
    const u = new URL("/briefing", window.location.origin);
    if (nome.trim()) u.searchParams.set("nome", nome.trim());
    if (empresa.trim()) u.searchParams.set("empresa", empresa.trim());
    return u.toString();
  }, [nome, empresa]);
  const copiar = async () => { await navigator.clipboard.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 1800); };
  const input = "w-full bg-transparent border-b border-dark-fg/20 pb-2 text-sm text-dark-fg placeholder:text-dark-fg/30 focus:outline-none focus:border-primary";
  return (
    <div className="rounded-2xl border border-dark-fg/10 p-5">
      <p className="mb-1 flex items-center gap-2 text-sm font-medium text-dark-fg"><Link2 className="h-4 w-4" /> Link para o cliente</p>
      <p className="mb-4 text-xs text-dark-fg/40">Opcional: preencha para o formulário já abrir com o nome.</p>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do cliente" className={input} />
        <input value={empresa} onChange={(e) => setEmpresa(e.target.value)} placeholder="Empresa" className={input} />
      </div>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg bg-dark-fg/5 px-3 py-2 text-xs text-dark-fg/70">{link}</code>
        <button type="button" onClick={copiar} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground">
          {copiado ? <><Check className="h-3.5 w-3.5" /> Copiado</> : <><Copy className="h-3.5 w-3.5" /> Copiar</>}
        </button>
      </div>
    </div>
  );
}

/* ───────────── Detalhe ───────────── */

function Linha({ rotulo, valor }: { rotulo: string; valor?: string | null }) {
  if (!valor || !String(valor).trim()) return null;
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-xs uppercase tracking-wider text-dark-fg/40">{rotulo}</dt>
      <dd className="whitespace-pre-wrap text-sm text-dark-fg/90">{valor}</dd>
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-dark-fg/10 pt-5">
      <h3 className="mb-1 text-sm font-semibold text-dark-fg">{titulo}</h3>
      <dl className="divide-y divide-dark-fg/5">{children}</dl>
    </section>
  );
}

function Detalhe({ b, onMudou, onApagou }: { b: Briefing; onMudou: (b: Briefing) => void; onApagou: (id: string) => void }) {
  const [copiado, setCopiado] = useState(false);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const d = b.dados;

  // Links temporários (1 h) para ver/baixar os arquivos do bucket privado
  useEffect(() => {
    let vivo = true;
    setLinks({});
    if (!b.arquivos.length) return;
    sb<{ path: string | null; signedURL: string | null }[]>("/storage/v1/object/sign/briefings", {
      method: "POST",
      body: { expiresIn: 3600, paths: b.arquivos.map((a) => a.path) },
    })
      .then((lista) => {
        if (!vivo) return;
        const m: Record<string, string> = {};
        lista.forEach((x) => { if (x.path && x.signedURL) m[x.path] = `${SB_URL}/storage/v1${x.signedURL}`; });
        setLinks(m);
      })
      .catch(() => vivo && setErro("Não foi possível gerar os links dos arquivos."));
    return () => { vivo = false; };
  }, [b.id, b.arquivos]);

  const copiar = async () => {
    await navigator.clipboard.writeText(resumoBriefing(d, b.arquivos, b.created_at));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  const mudarStatus = async (status: Status) => {
    try {
      await sb(`/rest/v1/briefings?id=eq.${b.id}`, { method: "PATCH", body: { status }, prefer: "return=minimal" });
      onMudou({ ...b, status });
    } catch (x: any) { setErro(String(x.message || x)); }
  };

  const apagar = async () => {
    if (!window.confirm(`Apagar o briefing de ${b.nome} e os arquivos enviados? Não dá para desfazer.`)) return;
    try {
      if (b.arquivos.length) await sb("/storage/v1/object/briefings", { method: "DELETE", body: { prefixes: b.arquivos.map((a) => a.path) } });
      await sb(`/rest/v1/briefings?id=eq.${b.id}`, { method: "DELETE", prefer: "return=minimal" });
      onApagou(b.id);
    } catch (x: any) { setErro(String(x.message || x)); }
  };

  const logo = b.arquivos.find((a) => a.logo);

  return (
    <article className="space-y-6">
      <header className="space-y-4">
        <div className="flex items-center gap-4">
        {logo && links[logo.path] && logo.tipo.startsWith("image/") && (
          <img src={links[logo.path]} alt={`Logomarca de ${b.nome}`} className="h-16 w-16 rounded-xl bg-white/90 object-contain p-1.5" />
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-semibold text-dark-fg">{b.nome}</h2>
          <p className="text-sm text-dark-fg/50">{[b.empresa, dataBR(b.created_at)].filter(Boolean).join(" · ")}</p>
        </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={b.status} onChange={(e) => mudarStatus(e.target.value as Status)}
            className="rounded-full border border-dark-fg/15 bg-dark-bg px-3 py-2 text-xs text-dark-fg focus:outline-none focus:border-primary">
            {(Object.keys(STATUS) as Status[]).map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
          </select>
          <button type="button" onClick={copiar} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground">
            {copiado ? <><Check className="h-3.5 w-3.5" /> Resumo copiado</> : <><Copy className="h-3.5 w-3.5" /> Copiar resumo</>}
          </button>
          <button type="button" onClick={apagar} title="Apagar" className="rounded-full border border-dark-fg/15 p-2 text-dark-fg/50 hover:border-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
        </div>
      </header>
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}

      <Bloco titulo="Contato">
        <Linha rotulo="E-mail" valor={d.email} />
        <Linha rotulo="WhatsApp" valor={d.whatsapp} />
        <Linha rotulo="Site / rede social" valor={d.siteAtual} />
      </Bloco>
      <Bloco titulo="Projeto">
        <Linha rotulo="Serviço" valor={comOutro(d, "tipos")} />
        <Linha rotulo="Objetivo" valor={d.objetivo} />
      </Bloco>
      <Bloco titulo="Público e problema">
        <Linha rotulo="Público-alvo" valor={d.publico} />
        <Linha rotulo="Problema" valor={d.problema} />
        <Linha rotulo="Concorrentes" valor={d.concorrentes} />
      </Bloco>
      <Bloco titulo="Referências">
        {d.referencias.filter((r) => r.url || r.gostou).map((r, i) => (
          <div key={i} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
            <dt className="text-xs uppercase tracking-wider text-dark-fg/40">Referência {i + 1}</dt>
            <dd className="text-sm text-dark-fg/90">
              {r.url && <a href={/^https?:\/\//i.test(r.url) ? r.url : `https://${r.url}`} target="_blank" rel="noopener noreferrer" className="break-all text-primary hover:underline">{r.url}</a>}
              {r.gostou && <p className="mt-1 whitespace-pre-wrap text-dark-fg/70">{r.gostou}</p>}
            </dd>
          </div>
        ))}
        <Linha rotulo="Não gosta" valor={d.naoGosta} />
      </Bloco>
      <Bloco titulo="Visual">
        <Linha rotulo="Identidade" valor={comOutro(d, "identidade")} />
        <Linha rotulo="Cores" valor={d.cores} />
        <Linha rotulo="Evitar" valor={d.coresEvitar} />
        <Linha rotulo="Estilo" valor={comOutro(d, "estilos")} />
      </Bloco>
      <Bloco titulo="Funcionalidades">
        <Linha rotulo="Essenciais" valor={d.essenciais} />
        <Linha rotulo="Desejáveis" valor={d.desejaveis} />
      </Bloco>
      <Bloco titulo="Conteúdo e prazo">
        <Linha rotulo="Textos" valor={comOutro(d, "textos")} />
        <Linha rotulo="Imagens" valor={comOutro(d, "imagens")} />
        <Linha rotulo="Prazo" valor={comOutro(d, "prazo")} />
        <Linha rotulo="Orçamento" valor={comOutro(d, "orcamento")} />
        <Linha rotulo="Quem aprova" valor={d.aprovador} />
        <Linha rotulo="Observações" valor={d.observacoes} />
      </Bloco>
      {b.arquivos.length > 0 && (
        <Bloco titulo="Arquivos">
          {b.arquivos.map((a) => (
            <div key={a.path} className="flex items-center gap-3 py-3 text-sm">
              <span className="min-w-0 flex-1 truncate text-dark-fg/90">{a.logo && <span className="mr-2 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] uppercase text-primary">Logo</span>}{a.nome}</span>
              <span className="text-xs text-dark-fg/40">{tamanhoLegivel(a.tamanho)}</span>
              {links[a.path]
                ? <a href={links[a.path]} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline"><Download className="h-3.5 w-3.5" /> Abrir</a>
                : <Loader2 className="h-3.5 w-3.5 animate-spin text-dark-fg/30" />}
            </div>
          ))}
        </Bloco>
      )}
    </article>
  );
}

/* ───────────── Painel ───────────── */

function Painel({ onSair }: { onSair: () => void }) {
  const [lista, setLista] = useState<Briefing[] | null>(null);
  const [sel, setSel] = useState<string | null>(() => new URLSearchParams(window.location.search).get("id"));
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true); setErro("");
    try {
      const r = await sb<Briefing[]>("/rest/v1/briefings?select=*&order=created_at.desc&limit=500");
      setLista(r ?? []);
      setSel((s) => s ?? r?.[0]?.id ?? null);
    } catch (x: any) {
      const m = String(x.message || x);
      if (/Sessão expirada/.test(m)) return onSair();
      setErro(/42P01|does not exist|PGRST205/.test(m) ? "A tabela de briefings ainda não existe no Supabase (rode supabase/briefing.sql)." : m);
    } finally { setCarregando(false); }
  }, [onSair]);

  useEffect(() => { carregar(); }, [carregar]);

  const atual = lista?.find((b) => b.id === sel) ?? null;
  const novos = lista?.filter((b) => b.status === "novo").length ?? 0;

  return (
    <div className="min-h-[100svh]">
      <div className="sticky top-0 z-20 border-b border-dark-fg/10 bg-dark-bg/80 backdrop-blur-2xl">
        <div className="container-wide flex items-center justify-between gap-4 py-4">
          <div className="flex items-baseline gap-3">
            <MarcaWeliton className="text-sm font-medium text-dark-fg" />
            <span className="text-xs text-dark-fg/40">/ M.A.X.{novos ? ` · ${novos} briefing${novos > 1 ? "s" : ""} novo${novos > 1 ? "s" : ""}` : ""}</span>
            <span className="text-dark-fg"><PainelMaxNav atual="briefings" /></span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="hidden text-dark-fg/40 sm:inline">{auth?.email}</span>
            <button type="button" onClick={carregar} title="Atualizar" className="rounded-full border border-dark-fg/15 p-2 text-dark-fg/60 hover:text-dark-fg"><RefreshCw className={`h-4 w-4 ${carregando ? "animate-spin" : ""}`} /></button>
            <button type="button" onClick={() => { saveAuth(null); onSair(); }} className="inline-flex items-center gap-1.5 rounded-full border border-dark-fg/15 px-3 py-2 text-dark-fg/60 hover:text-dark-fg"><LogOut className="h-3.5 w-3.5" /> Sair</button>
          </div>
        </div>
      </div>

      <div className="container-wide grid gap-8 py-8 lg:grid-cols-[340px_1fr] lg:gap-12">
        <aside className="space-y-6">
          <GerarLink />
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
          {lista === null && !erro && <Loader2 className="h-5 w-5 animate-spin text-dark-fg/40" />}
          {lista?.length === 0 && <p className="text-sm text-dark-fg/50">Nenhum briefing recebido ainda.</p>}
          <ul className="space-y-2">
            {lista?.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => setSel(b.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${b.id === sel ? "border-primary bg-primary/10" : "border-dark-fg/10 hover:border-dark-fg/30"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-dark-fg">{b.nome}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${STATUS_COR[b.status]}`}>{STATUS[b.status]}</span>
                  </div>
                  <p className="mt-1 truncate text-xs text-dark-fg/50">{[b.empresa, b.dados.tipos.join(", ")].filter(Boolean).join(" · ") || b.email}</p>
                  <p className="mt-1 text-[11px] text-dark-fg/30">{dataBR(b.created_at)}{b.arquivos.length ? ` · 📎 ${b.arquivos.length}` : ""}</p>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0">
          {atual
            ? <Detalhe key={atual.id} b={atual}
                onMudou={(nb) => setLista((l) => l?.map((x) => (x.id === nb.id ? nb : x)) ?? null)}
                onApagou={(id) => { setLista((l) => l?.filter((x) => x.id !== id) ?? null); setSel(null); }} />
            : lista && lista.length > 0 && <p className="text-sm text-dark-fg/50">Escolha um briefing na lista.</p>}
        </div>
      </div>
    </div>
  );
}

export default function AdminBriefing() {
  const [logado, setLogado] = useState<boolean>(!!auth);

  useEffect(() => {
    const prev = document.title;
    document.title = "M.A.X. · briefings";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { document.title = prev; meta.remove(); };
  }, []);

  const sair = useCallback(() => setLogado(false), []);

  return (
    <main className="section-dark min-h-[100svh]">
      {!SB_URL || !SB_ANON
        ? <p className="p-10 text-sm text-dark-fg/60">Falta configurar VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.</p>
        : logado ? <Painel onSair={sair} /> : <Login onDone={() => setLogado(true)} />}
    </main>
  );
}
