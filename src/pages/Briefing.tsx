// src/pages/Briefing.tsx — briefing para clientes (rota /briefing, fora do menu e dos buscadores).
// O Weliton manda o link; o cliente preenche e envia. Respostas: /admin-briefing.
// Aceita ?nome=Fulano&empresa=Tal no link para já chegar preenchido.

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check, Clock, FileText, ImagePlus, Loader2, Lock, Paperclip, Save, X } from "lucide-react";
import {
  ARQ_ACCEPT, ARQ_MAX_BYTES, ARQ_MAX_OUTROS, BRIEFING_VAZIO, CONTEUDO, ESTILOS, IDENTIDADE, ORCAMENTOS, PRAZOS, TIPOS_SERVICO,
  tamanhoLegivel, type BriefingDados, type CampoOutro,
} from "@/lib/briefing";
import { MarcaWeliton } from "@/components/MarcaWeliton";

const RASCUNHO_KEY = "briefing_rascunho_v1";
const SB_ANON = (((import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "").trim();
const EASE = [0.25, 0.1, 0.25, 1] as const;

const SECOES = [
  { id: "voce", titulo: "Sobre você" },
  { id: "projeto", titulo: "O projeto" },
  { id: "publico", titulo: "Público e problema" },
  { id: "referencias", titulo: "Referências" },
  { id: "visual", titulo: "Identidade visual" },
  { id: "funcionalidades", titulo: "Funcionalidades" },
  { id: "conteudo", titulo: "Conteúdo e arquivos" },
  { id: "prazo", titulo: "Prazo e investimento" },
] as const;

/* ───────────── Campos ───────────── */

const inputCls =
  "w-full rounded-xl border border-dark-fg/10 bg-dark-fg/[0.03] px-4 py-3 text-[15px] text-dark-fg placeholder:text-dark-fg/30 transition-colors focus:border-primary/70 focus:bg-dark-fg/[0.05] focus:outline-none focus:ring-4 focus:ring-primary/10";

function Rotulo({ children, obrigatorio, dica }: { children: React.ReactNode; obrigatorio?: boolean; dica?: string }) {
  return (
    <span className="mb-2.5 block">
      <span className="text-sm font-medium text-dark-fg/85">{children}{obrigatorio && <span className="text-primary"> *</span>}</span>
      {dica && <span className="mt-0.5 block text-xs text-dark-fg/40">{dica}</span>}
    </span>
  );
}

function Texto({ rotulo, valor, onChange, obrigatorio, dica, placeholder, tipo = "text", erro, autoComplete }: {
  rotulo: string; valor: string; onChange: (v: string) => void; obrigatorio?: boolean; dica?: string; placeholder?: string; tipo?: string; erro?: string; autoComplete?: string;
}) {
  return (
    <label className="block">
      <Rotulo obrigatorio={obrigatorio} dica={dica}>{rotulo}</Rotulo>
      <input type={tipo} value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete}
        aria-invalid={!!erro} className={`${inputCls} ${erro ? "border-destructive/70" : ""}`} />
      {erro && <p className="mt-1.5 text-xs text-destructive">{erro}</p>}
    </label>
  );
}

function Area({ rotulo, valor, onChange, obrigatorio, dica, placeholder, erro, linhas = 3 }: {
  rotulo: string; valor: string; onChange: (v: string) => void; obrigatorio?: boolean; dica?: string; placeholder?: string; erro?: string; linhas?: number;
}) {
  return (
    <label className="block">
      <Rotulo obrigatorio={obrigatorio} dica={dica}>{rotulo}</Rotulo>
      <textarea rows={linhas} value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        aria-invalid={!!erro} className={`${inputCls} resize-y min-h-[88px] ${erro ? "border-destructive/70" : ""}`} />
      {erro && <p className="mt-1.5 text-xs text-destructive">{erro}</p>}
    </label>
  );
}

/** Lista de opções em "pílulas". Se tiver "Outro", abre um campo para o cliente escrever. */
function Chips({ rotulo, opcoes, valor, onChange, multiplo, dica, outro, onOutro, outroPlaceholder }: {
  rotulo: string; opcoes: readonly string[]; valor: string[] | string; onChange: (v: any) => void; multiplo?: boolean; dica?: string;
  outro?: string; onOutro?: (v: string) => void; outroPlaceholder?: string;
}) {
  const sel = (o: string) => (multiplo ? (valor as string[]).includes(o) : valor === o);
  const toggle = (o: string) => {
    // Atualização funcional: dois toques seguidos não se sobrescrevem
    if (multiplo) onChange((v: string[]) => (v.includes(o) ? v.filter((x) => x !== o) : [...v, o]));
    else onChange((v: string) => (v === o ? "" : o));
  };
  return (
    <fieldset>
      <legend className="w-full"><Rotulo dica={dica ?? (multiplo ? "Pode marcar mais de um." : undefined)}>{rotulo}</Rotulo></legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={sel(o)}
            onClick={() => toggle(o)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-all ${
              sel(o)
                ? "border-primary/60 bg-primary/15 text-dark-fg shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]"
                : "border-dark-fg/10 bg-dark-fg/[0.02] text-dark-fg/65 hover:border-dark-fg/30 hover:text-dark-fg"
            }`}
          >
            {sel(o) && <Check className="h-3.5 w-3.5 text-primary" />}
            {o === "Outro" ? "Outro…" : o}
          </button>
        ))}
      </div>
      {onOutro && sel("Outro") && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="mt-3">
          <input autoFocus value={outro ?? ""} onChange={(e) => onOutro(e.target.value)} aria-label={`${rotulo}: outro`}
            placeholder={outroPlaceholder ?? "Escreva aqui o que não está na lista"} className={inputCls} />
        </motion.div>
      )}
    </fieldset>
  );
}

function Secao({ n, id, titulo, sub, children }: { n: number; id: string; titulo: string; sub?: string; children: React.ReactNode }) {
  return (
    <motion.section
      id={id}
      data-secao={id}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: EASE }}
      className="scroll-mt-24 rounded-3xl border border-dark-fg/[0.07] bg-gradient-to-b from-dark-fg/[0.035] to-dark-fg/[0.01] p-6 sm:p-9"
    >
      <header className="mb-8 flex items-start gap-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 font-mono text-xs text-primary">
          {String(n).padStart(2, "0")}
        </span>
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-dark-fg sm:text-xl">{titulo}</h2>
          {sub && <p className="mt-1 text-sm text-dark-fg/50">{sub}</p>}
        </div>
      </header>
      <div className="space-y-7">{children}</div>
    </motion.section>
  );
}

function Rodape() {
  return (
    <footer className="relative z-10 w-full border-t border-dark-fg/[0.07]">
      <div className="container-wide flex flex-col items-start justify-between gap-2 py-8 text-xs text-dark-fg/35 sm:flex-row sm:items-center">
        <MarcaWeliton className="text-sm font-medium text-dark-fg/60" />
        <span>Briefing confidencial · usado só para preparar a sua proposta</span>
      </div>
    </footer>
  );
}

// Brilho azul suave no topo (no lugar da marca d'água)
function Fundo() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[560px] overflow-hidden">
      <div className="absolute left-1/2 top-[-280px] h-[560px] w-[1100px] -translate-x-1/2 rounded-full bg-primary/[0.13] blur-[120px]" />
    </div>
  );
}

/* ───────────── Página ───────────── */

type Erros = Partial<Record<"nome" | "email" | "objetivo" | "arquivos" | "geral", string>>;

export default function Briefing() {
  const [params] = useSearchParams();
  const [d, setD] = useState<BriefingDados>(() => {
    let base = BRIEFING_VAZIO;
    try {
      const salvo = JSON.parse(localStorage.getItem(RASCUNHO_KEY) || "null");
      if (salvo && typeof salvo === "object") base = { ...BRIEFING_VAZIO, ...salvo, outros: { ...(salvo.outros ?? {}) } };
    } catch {}
    return {
      ...base,
      nome: base.nome || (params.get("nome") ?? "").slice(0, 120),
      empresa: base.empresa || (params.get("empresa") ?? "").slice(0, 160),
    };
  });
  const [logo, setLogo] = useState<File | null>(null);
  const [outros, setOutros] = useState<File[]>([]);
  const [armadilha, setArmadilha] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const [etapa, setEtapa] = useState<"" | "arquivos" | "salvando">("");
  const [enviado, setEnviado] = useState(false);
  const [ativa, setAtiva] = useState<string>(SECOES[0].id);
  const logoRef = useRef<HTMLInputElement>(null);
  const outrosRef = useRef<HTMLInputElement>(null);
  const logoPrevia = useMemo(() => (logo && logo.type.startsWith("image/") ? URL.createObjectURL(logo) : ""), [logo]);
  useEffect(() => () => { if (logoPrevia) URL.revokeObjectURL(logoPrevia); }, [logoPrevia]);

  const set = <K extends keyof BriefingDados>(k: K) => (v: BriefingDados[K] | ((atual: BriefingDados[K]) => BriefingDados[K])) =>
    setD((x) => ({ ...x, [k]: typeof v === "function" ? (v as (a: BriefingDados[K]) => BriefingDados[K])(x[k]) : v }));
  const setOutro = (k: CampoOutro) => (v: string) => setD((x) => ({ ...x, outros: { ...x.outros, [k]: v } }));
  const setRef = (i: number, k: "url" | "gostou", v: string) =>
    setD((x) => ({ ...x, referencias: x.referencias.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));

  // Fora dos buscadores e com título próprio
  useEffect(() => {
    const prev = document.title;
    document.title = "Briefing · Weliton Dev";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { document.title = prev; meta.remove(); };
  }, []);

  // Rascunho salvo no aparelho do cliente (os arquivos não entram)
  useEffect(() => {
    if (enviado) return;
    const t = setTimeout(() => { try { localStorage.setItem(RASCUNHO_KEY, JSON.stringify(d)); } catch {} }, 500);
    return () => clearTimeout(t);
  }, [d, enviado]);

  // Seção visível, para destacar no índice lateral
  useEffect(() => {
    if (enviado) return;
    const obs = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => { if (e.isIntersecting) setAtiva((e.target as HTMLElement).dataset.secao ?? ""); }),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    document.querySelectorAll("[data-secao]").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [enviado]);

  // O que já foi respondido em cada seção (para o ✓ do índice)
  const feitas = useMemo<Record<string, boolean>>(() => ({
    voce: !!(d.nome.trim() && d.email.trim()),
    projeto: !!(d.tipos.length && d.objetivo.trim()),
    publico: !!(d.publico.trim() || d.problema.trim()),
    referencias: d.referencias.some((r) => r.url.trim()),
    visual: !!(d.identidade || d.estilos.length || logo),
    funcionalidades: !!d.essenciais.trim(),
    conteudo: !!(d.textos || d.imagens || outros.length),
    prazo: !!(d.prazo && d.orcamento),
  }), [d, logo, outros.length]);
  const progresso = Math.round((Object.values(feitas).filter(Boolean).length / SECOES.length) * 100);

  const checarArquivo = (f: File) => {
    if (f.size > ARQ_MAX_BYTES) return `"${f.name}" passa de 10 MB.`;
    if (!/\.(png|jpe?g|webp|svg|gif|pdf|zip|ai|eps|psd|docx?|txt)$/i.test(f.name)) return `"${f.name}" não é um formato aceito.`;
    return "";
  };

  const escolherLogo = (f?: File) => {
    if (!f) return;
    const e = checarArquivo(f);
    setErros((x) => ({ ...x, arquivos: e || undefined }));
    if (!e) setLogo(f);
  };

  const escolherOutros = (lista: FileList | null) => {
    if (!lista) return;
    const novos: File[] = [];
    for (const f of Array.from(lista)) {
      const e = checarArquivo(f);
      if (e) { setErros((x) => ({ ...x, arquivos: e })); continue; }
      novos.push(f);
    }
    setOutros((x) => {
      const junto = [...x, ...novos];
      if (junto.length > ARQ_MAX_OUTROS) setErros((y) => ({ ...y, arquivos: `Até ${ARQ_MAX_OUTROS} arquivos além da logomarca.` }));
      return junto.slice(0, ARQ_MAX_OUTROS);
    });
  };

  const validar = (): Erros => {
    const e: Erros = {};
    if (d.nome.trim().length < 2) e.nome = "Informe seu nome.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = "Informe um e-mail válido.";
    if (!d.objetivo.trim()) e.objetivo = "Conte em poucas palavras o objetivo do projeto.";
    return e;
  };

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validar();
    setErros(e);
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector("[aria-invalid=true]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
      return;
    }

    try {
      // 1) Arquivos: a API devolve URLs assinadas e o navegador manda direto ao Storage
      const arquivos = [...(logo ? [{ f: logo, logo: true }] : []), ...outros.map((f) => ({ f, logo: false }))];
      let id: string | undefined;
      const enviados: { path: string; nome: string; tipo: string; tamanho: number; logo: boolean }[] = [];
      if (arquivos.length) {
        setEtapa("arquivos");
        const r = await fetch("/api/briefing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ acao: "arquivos", arquivos: arquivos.map((a) => ({ nome: a.f.name, tipo: a.f.type, tamanho: a.f.size, logo: a.logo })) }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.erro || "Não foi possível enviar os arquivos.");
        id = j.id;
        await Promise.all(arquivos.map(async (a, i) => {
          const alvo = j.arquivos[i];
          const up = await fetch(alvo.url, {
            method: "PUT",
            headers: { "Content-Type": a.f.type || "application/octet-stream", "x-upsert": "false", ...(SB_ANON ? { apikey: SB_ANON } : {}) },
            body: a.f,
          });
          if (!up.ok) throw new Error(`Falha ao enviar "${a.f.name}". Tente de novo.`);
          enviados.push({ path: alvo.path, nome: a.f.name, tipo: a.f.type, tamanho: a.f.size, logo: a.logo });
        }));
      }

      // 2) Respostas
      setEtapa("salvando");
      const r = await fetch("/api/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "enviar", id, dados: d, arquivos: enviados, site_extra: armadilha }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.erro || "Não foi possível enviar agora.");

      try { localStorage.removeItem(RASCUNHO_KEY); } catch {}
      setEnviado(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (x: any) {
      setErros({ geral: String(x?.message || "Não foi possível enviar agora. Tente de novo em instantes.") });
    } finally {
      setEtapa("");
    }
  };

  const primeiroNome = d.nome.trim().split(" ")[0];

  /* ── Tela de agradecimento ── */
  if (enviado) {
    return (
      <main className="section-dark relative flex min-h-[100svh] flex-col overflow-hidden">
        <Fundo />
        <div className="container-wide relative z-10 w-full py-5"><MarcaWeliton className="text-sm font-medium text-dark-fg" /></div>
        <div className="container-wide relative z-10 flex w-full flex-1 items-center py-16">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}
            className="max-w-xl rounded-3xl border border-dark-fg/[0.07] bg-dark-fg/[0.03] p-8 sm:p-12">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 ring-1 ring-primary/40"><Check className="h-6 w-6 text-primary" /></div>
            <h1 className="mb-4 text-3xl font-semibold leading-tight tracking-tight text-dark-fg sm:text-4xl">Briefing recebido{primeiroNome ? `, ${primeiroNome}` : ""}!</h1>
            <p className="text-base leading-relaxed text-dark-fg/60">Obrigado pelo tempo. Vou ler tudo com calma e volto a falar com você em até 2 dias úteis, pelo e-mail ou WhatsApp que você informou.</p>
          </motion.div>
        </div>
        <Rodape />
      </main>
    );
  }

  const ocupado = etapa !== "";

  return (
    <main className="section-dark relative min-h-[100svh] overflow-x-clip">
      <Fundo />

      {/* Barra superior com a marca e o progresso */}
      <div className="sticky top-0 z-30 border-b border-dark-fg/[0.06] bg-dark-bg/75 backdrop-blur-2xl">
        <div className="container-wide flex items-center justify-between py-4">
          <MarcaWeliton className="text-sm font-medium text-dark-fg" />
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-dark-fg/45 sm:inline">{progresso}% preenchido</span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-dark-fg/10 sm:w-32">
              <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${Math.max(progresso, 4)}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="container-wide relative z-10 pb-24 pt-16 sm:pt-24">
        {/* Abertura */}
        <div className="mx-auto mb-14 max-w-5xl sm:mb-20">
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-dark-fg/10 bg-dark-fg/[0.03] px-3 py-1 text-xs text-dark-fg/60">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Briefing de projeto
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}
            className="mb-6 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-dark-fg sm:text-5xl md:text-6xl">
            Vamos entender o seu projeto{primeiroNome ? <>, <span className="text-primary">{primeiroNome}</span></> : ""}.
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
            className="mb-8 max-w-xl text-base leading-relaxed text-dark-fg/60 sm:text-lg">
            Responda do seu jeito: não existe resposta errada. Quanto mais eu souber sobre o que você gosta, mais certeira fica a proposta.
          </motion.p>
          <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-dark-fg/50">
            <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary/80" /> Cerca de 10 minutos</li>
            <li className="flex items-center gap-2"><Save className="h-4 w-4 text-primary/80" /> Salvo automaticamente neste aparelho</li>
            <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-primary/80" /> Só eu vejo as respostas</li>
          </motion.ul>
        </div>

        <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[200px_1fr] lg:gap-14">
          {/* Índice lateral */}
          <nav aria-label="Etapas do briefing" className="hidden lg:block">
            <ol className="sticky top-28 space-y-1">
              {SECOES.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}
                    onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                      ativa === s.id ? "bg-dark-fg/[0.05] text-dark-fg" : "text-dark-fg/45 hover:text-dark-fg/80"
                    }`}>
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                      feitas[s.id] ? "bg-primary text-primary-foreground" : ativa === s.id ? "border border-primary text-primary" : "border border-dark-fg/20"
                    }`}>
                      {feitas[s.id] ? <Check className="h-3 w-3" /> : i + 1}
                    </span>
                    {s.titulo}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <form onSubmit={enviar} noValidate className="min-w-0 space-y-6">
            {/* armadilha para robôs */}
            <input type="text" tabIndex={-1} autoComplete="off" value={armadilha} onChange={(e) => setArmadilha(e.target.value)} className="hidden" aria-hidden />

            <Secao n={1} id="voce" titulo="Sobre você" sub="Para eu saber com quem estou falando.">
              <div className="grid gap-6 sm:grid-cols-2">
                <Texto rotulo="Seu nome" obrigatorio valor={d.nome} onChange={set("nome")} erro={erros.nome} autoComplete="name" />
                <Texto rotulo="E-mail" obrigatorio tipo="email" valor={d.email} onChange={set("email")} erro={erros.email} autoComplete="email" placeholder="voce@email.com" />
                <Texto rotulo="WhatsApp" tipo="tel" valor={d.whatsapp} onChange={set("whatsapp")} placeholder="(86) 9 9999-9999" autoComplete="tel" />
                <Texto rotulo="Empresa ou nome do projeto" valor={d.empresa} onChange={set("empresa")} autoComplete="organization" />
              </div>
              <Texto rotulo="Já tem site ou rede social?" valor={d.siteAtual} onChange={set("siteAtual")} placeholder="Link do site atual ou do Instagram" />
            </Secao>

            <Secao n={2} id="projeto" titulo="O projeto" sub="O que você quer construir e por quê.">
              <Chips rotulo="Que tipo de serviço você procura?" multiplo opcoes={TIPOS_SERVICO} valor={d.tipos} onChange={set("tipos")}
                outro={d.outros.tipos} onOutro={setOutro("tipos")} outroPlaceholder="Qual serviço?" />
              <Area rotulo="Qual é o objetivo principal?" obrigatorio valor={d.objetivo} onChange={set("objetivo")} erro={erros.objetivo}
                placeholder="Ex.: vender mais pelo site, passar mais credibilidade, automatizar o atendimento…" />
            </Secao>

            <Secao n={3} id="publico" titulo="Público e problema" sub="Para quem é, e o que precisa melhorar.">
              <Area rotulo="Quem é o seu público?" valor={d.publico} onChange={set("publico")} placeholder="Idade, profissão, região, como chegam até você…" />
              <Area rotulo="Que problema o projeto precisa resolver?" valor={d.problema} onChange={set("problema")} placeholder="O que hoje dá trabalho, se perde ou não funciona bem?" />
              <Texto rotulo="Concorrentes que você acompanha" valor={d.concorrentes} onChange={set("concorrentes")} placeholder="Nomes ou links (opcional)" />
            </Secao>

            <Secao n={4} id="referencias" titulo="Referências" sub="Até 3 sites ou apps que você gosta, de qualquer área. Conte o que chamou a sua atenção em cada um.">
              <div className="space-y-4">
                {d.referencias.map((r, i) => (
                  <div key={i} className="rounded-2xl border border-dark-fg/[0.07] bg-dark-bg/40 p-4 sm:p-5">
                    <p className="mb-3 text-xs font-medium uppercase tracking-wider text-dark-fg/35">Referência {i + 1}</p>
                    <div className="grid gap-4 sm:grid-cols-[1fr_1.3fr]">
                      <input type="url" value={r.url} onChange={(e) => setRef(i, "url", e.target.value)} placeholder="https://" aria-label={`Link da referência ${i + 1}`} className={inputCls} />
                      <input value={r.gostou} onChange={(e) => setRef(i, "gostou", e.target.value)} placeholder="O que você gostou? Cores, animações, layout…" aria-label={`O que gostou na referência ${i + 1}`} className={inputCls} />
                    </div>
                  </div>
                ))}
              </div>
              <Area rotulo="E o que você NÃO gosta?" valor={d.naoGosta} onChange={set("naoGosta")} placeholder="Sites, cores ou estilos que você quer evitar." />
            </Secao>

            <Secao n={5} id="visual" titulo="Identidade visual" sub="Logo, cores e a sensação que a marca deve passar.">
              <Chips rotulo="Você já tem identidade visual?" opcoes={IDENTIDADE} valor={d.identidade} onChange={set("identidade")}
                outro={d.outros.identidade} onOutro={setOutro("identidade")} />

              {/* Logomarca */}
              <div>
                <Rotulo dica="PNG, SVG, PDF ou AI, até 10 MB. Se ainda não tiver, pode pular.">Envie sua logomarca</Rotulo>
                <input ref={logoRef} type="file" accept={ARQ_ACCEPT} className="hidden" onChange={(e) => { escolherLogo(e.target.files?.[0]); e.target.value = ""; }} />
                {logo ? (
                  <div className="flex items-center gap-4 rounded-2xl border border-primary/30 bg-primary/[0.06] p-4">
                    {logoPrevia
                      ? <img src={logoPrevia} alt="Prévia da logomarca" className="h-16 w-16 rounded-xl bg-dark-fg/90 object-contain p-1.5" />
                      : <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-dark-fg/5"><FileText className="h-7 w-7 text-dark-fg/50" /></span>}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-dark-fg">{logo.name}</p>
                      <p className="text-xs text-dark-fg/45">{tamanhoLegivel(logo.size)} · pronta para enviar</p>
                    </div>
                    <button type="button" onClick={() => setLogo(null)} className="rounded-full p-2 text-dark-fg/50 hover:bg-dark-fg/10 hover:text-dark-fg" aria-label="Remover logomarca"><X className="h-4 w-4" /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => logoRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); escolherLogo(e.dataTransfer.files?.[0]); }}
                    className="group flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-dark-fg/15 bg-dark-bg/40 px-6 py-10 text-sm text-dark-fg/55 transition-colors hover:border-primary/60 hover:text-dark-fg">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-dark-fg/[0.05] transition-colors group-hover:bg-primary/15">
                      <ImagePlus className="h-5 w-5 group-hover:text-primary" />
                    </span>
                    <span><span className="font-medium text-dark-fg">Clique para escolher</span> ou arraste a logomarca aqui</span>
                  </button>
                )}
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <Texto rotulo="Cores que você gosta" valor={d.cores} onChange={set("cores")} placeholder="Ex.: azul-marinho e dourado" />
                <Texto rotulo="Cores a evitar" valor={d.coresEvitar} onChange={set("coresEvitar")} placeholder="Ex.: vermelho" />
              </div>
              <Chips rotulo="Que sensação o visual deve passar?" multiplo opcoes={ESTILOS} valor={d.estilos} onChange={set("estilos")}
                outro={d.outros.estilos} onOutro={setOutro("estilos")} outroPlaceholder="Ex.: elegante, jovem, artesanal…" />
            </Secao>

            <Secao n={6} id="funcionalidades" titulo="Funcionalidades" sub="O que precisa ter agora e o que pode vir depois.">
              <Area rotulo="O que é essencial ter?" valor={d.essenciais} onChange={set("essenciais")} placeholder="Ex.: botão de WhatsApp, catálogo, área do cliente, agendamento…" />
              <Area rotulo="O que seria bom ter, se der?" valor={d.desejaveis} onChange={set("desejaveis")} placeholder="Ideias para uma segunda etapa." />
            </Secao>

            <Secao n={7} id="conteudo" titulo="Conteúdo e arquivos" sub="Textos, fotos e o que mais ajudar.">
              <Chips rotulo="Textos do site" opcoes={CONTEUDO} valor={d.textos} onChange={set("textos")} outro={d.outros.textos} onOutro={setOutro("textos")} />
              <Chips rotulo="Fotos e imagens" opcoes={CONTEUDO} valor={d.imagens} onChange={set("imagens")} outro={d.outros.imagens} onOutro={setOutro("imagens")} />
              <div>
                <Rotulo dica={`Manual da marca, fotos, textos, rascunhos… até ${ARQ_MAX_OUTROS} arquivos de 10 MB.`}>Outros arquivos</Rotulo>
                <input ref={outrosRef} type="file" multiple accept={ARQ_ACCEPT} className="hidden" onChange={(e) => { escolherOutros(e.target.files); e.target.value = ""; }} />
                {outros.length > 0 && (
                  <ul className="mb-3 space-y-2">
                    {outros.map((f, i) => (
                      <li key={i} className="flex items-center gap-3 rounded-xl border border-dark-fg/[0.08] bg-dark-bg/40 px-4 py-3 text-sm">
                        <Paperclip className="h-4 w-4 shrink-0 text-primary/80" />
                        <span className="min-w-0 flex-1 truncate text-dark-fg">{f.name}</span>
                        <span className="text-xs text-dark-fg/40">{tamanhoLegivel(f.size)}</span>
                        <button type="button" onClick={() => setOutros((x) => x.filter((_, j) => j !== i))} className="rounded-full p-1 text-dark-fg/50 hover:text-dark-fg" aria-label={`Remover ${f.name}`}><X className="h-4 w-4" /></button>
                      </li>
                    ))}
                  </ul>
                )}
                {outros.length < ARQ_MAX_OUTROS && (
                  <button type="button" onClick={() => outrosRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full border border-dark-fg/10 bg-dark-fg/[0.02] px-4 py-2 text-sm text-dark-fg/70 transition-colors hover:border-dark-fg/30 hover:text-dark-fg">
                    <Paperclip className="h-4 w-4" /> Anexar arquivos
                  </button>
                )}
                {erros.arquivos && <p className="mt-2 text-xs text-destructive">{erros.arquivos}</p>}
              </div>
            </Secao>

            <Secao n={8} id="prazo" titulo="Prazo e investimento" sub="Ajuda a propor a solução certa para o seu momento.">
              <Chips rotulo="Para quando você precisa?" opcoes={PRAZOS} valor={d.prazo} onChange={set("prazo")}
                outro={d.outros.prazo} onOutro={setOutro("prazo")} outroPlaceholder="Ex.: até 15/03, lançamento da loja" />
              <Chips rotulo="Faixa de investimento" opcoes={ORCAMENTOS} valor={d.orcamento} onChange={set("orcamento")}
                outro={d.outros.orcamento} onOutro={setOutro("orcamento")} outroPlaceholder="Conte como prefere investir" />
              <Texto rotulo="Quem aprova as decisões do projeto?" valor={d.aprovador} onChange={set("aprovador")} placeholder="Você, um sócio, a diretoria…" />
              <Area rotulo="Algo mais que eu deva saber?" valor={d.observacoes} onChange={set("observacoes")} linhas={4} />
            </Secao>

            {/* Envio */}
            <div className="flex flex-col gap-5 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.12] to-transparent p-6 sm:flex-row sm:items-center sm:justify-between sm:p-9">
              <div>
                <p className="text-lg font-semibold text-dark-fg">Tudo certo?</p>
                <p className="mt-1 text-sm text-dark-fg/55">Você respondeu {Object.values(feitas).filter(Boolean).length} de {SECOES.length} etapas. Pode enviar mesmo sem completar tudo.</p>
                {erros.geral && <p role="alert" className="mt-3 text-sm text-destructive">{erros.geral}</p>}
                {(erros.nome || erros.email || erros.objetivo) && <p role="alert" className="mt-3 text-sm text-destructive">Faltam alguns campos obrigatórios.</p>}
              </div>
              <button type="submit" disabled={ocupado}
                className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-[15px] font-medium text-primary-foreground transition-all hover:brightness-110 disabled:opacity-60">
                {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {etapa === "arquivos" ? "Enviando arquivos…" : etapa === "salvando" ? "Enviando…" : "Enviar briefing"}
                {!ocupado && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
              </button>
            </div>
          </form>
        </div>
      </div>

      <Rodape />
    </main>
  );
}
