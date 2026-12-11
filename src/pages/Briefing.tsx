// src/pages/Briefing.tsx — briefing para clientes (rota /briefing, fora do menu e dos buscadores).
// O Weliton manda o link; o cliente preenche e envia. Respostas: /admin-briefing.
// Aceita ?nome=Fulano&empresa=Tal no link para já chegar preenchido.

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, FileText, ImagePlus, Loader2, Paperclip, X } from "lucide-react";
import {
  ARQ_ACCEPT, ARQ_MAX_BYTES, ARQ_MAX_OUTROS, BRIEFING_VAZIO, CONTEUDO, ESTILOS, IDENTIDADE, ORCAMENTOS, PRAZOS, TIPOS_SERVICO,
  tamanhoLegivel, type BriefingDados,
} from "@/lib/briefing";
import { MarcaWeliton } from "@/components/MarcaWeliton";

const RASCUNHO_KEY = "briefing_rascunho_v1";
const SB_ANON = (((import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "").trim();

/* ───────────── Marca ───────────── */

function MarcaDagua() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden select-none">
      <span className="whitespace-nowrap text-[22vw] font-medium leading-none tracking-tighter text-dark-fg/[0.025] -rotate-12">
        Weliton <span className="font-bold">Dev</span>
      </span>
    </div>
  );
}

/* ───────────── Campos ───────────── */

const inputCls =
  "w-full bg-transparent border-b border-dark-fg/20 pb-3 text-dark-fg placeholder:text-dark-fg/30 focus:outline-none focus:border-primary transition-colors text-base";

function Rotulo({ children, obrigatorio, dica }: { children: React.ReactNode; obrigatorio?: boolean; dica?: string }) {
  return (
    <span className="mb-3 block">
      <span className="text-sm font-medium text-dark-fg/80">{children}{obrigatorio && <span className="text-primary"> *</span>}</span>
      {dica && <span className="mt-1 block text-xs text-dark-fg/40">{dica}</span>}
    </span>
  );
}

function Texto({ rotulo, valor, onChange, obrigatorio, dica, placeholder, tipo = "text", erro, autoComplete }: {
  rotulo: string; valor: string; onChange: (v: string) => void; obrigatorio?: boolean; dica?: string; placeholder?: string; tipo?: string; erro?: string; autoComplete?: string;
}) {
  return (
    <label className="block">
      <Rotulo obrigatorio={obrigatorio} dica={dica}>{rotulo}</Rotulo>
      <input type={tipo} value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} className={inputCls} />
      {erro && <p className="mt-1 text-xs text-destructive">{erro}</p>}
    </label>
  );
}

function Area({ rotulo, valor, onChange, obrigatorio, dica, placeholder, erro, linhas = 3 }: {
  rotulo: string; valor: string; onChange: (v: string) => void; obrigatorio?: boolean; dica?: string; placeholder?: string; erro?: string; linhas?: number;
}) {
  return (
    <label className="block">
      <Rotulo obrigatorio={obrigatorio} dica={dica}>{rotulo}</Rotulo>
      <textarea rows={linhas} value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputCls} resize-none`} />
      {erro && <p className="mt-1 text-xs text-destructive">{erro}</p>}
    </label>
  );
}

function Chips({ rotulo, opcoes, valor, onChange, multiplo, dica }: {
  rotulo: string; opcoes: readonly string[]; valor: string[] | string; onChange: (v: any) => void; multiplo?: boolean; dica?: string;
}) {
  const sel = (o: string) => (multiplo ? (valor as string[]).includes(o) : valor === o);
  const toggle = (o: string) => {
    // Atualização funcional: dois toques seguidos não se sobrescrevem
    if (multiplo) onChange((v: string[]) => (v.includes(o) ? v.filter((x) => x !== o) : [...v, o]));
    else onChange((v: string) => (v === o ? "" : o));
  };
  return (
    <fieldset>
      <legend className="w-full"><Rotulo dica={dica}>{rotulo}</Rotulo></legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={sel(o)}
            onClick={() => toggle(o)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              sel(o) ? "border-primary bg-primary text-primary-foreground" : "border-dark-fg/15 text-dark-fg/70 hover:border-dark-fg/40 hover:text-dark-fg"
            }`}
          >
            {sel(o) && <Check className="-ml-1 mr-1 inline h-3.5 w-3.5" />}{o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Secao({ n, titulo, sub, children }: { n: number; titulo: string; sub?: string; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      className="border-t border-dark-fg/10 pt-10 sm:pt-12"
    >
      <div className="mb-8 flex items-baseline gap-4">
        <span className="font-mono text-xs text-primary">{String(n).padStart(2, "0")}</span>
        <div>
          <h2 className="text-xl font-semibold text-dark-fg sm:text-2xl">{titulo}</h2>
          {sub && <p className="mt-1 text-sm text-dark-fg/50">{sub}</p>}
        </div>
      </div>
      <div className="space-y-8 sm:space-y-10">{children}</div>
    </motion.section>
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
      if (salvo && typeof salvo === "object") base = { ...BRIEFING_VAZIO, ...salvo };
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
  const logoRef = useRef<HTMLInputElement>(null);
  const logoPrevia = useMemo(() => (logo && logo.type.startsWith("image/") ? URL.createObjectURL(logo) : ""), [logo]);
  useEffect(() => () => { if (logoPrevia) URL.revokeObjectURL(logoPrevia); }, [logoPrevia]);
  const outrosRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof BriefingDados>(k: K) => (v: BriefingDados[K] | ((atual: BriefingDados[K]) => BriefingDados[K])) =>
    setD((x) => ({ ...x, [k]: typeof v === "function" ? (v as (a: BriefingDados[K]) => BriefingDados[K])(x[k]) : v }));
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

  const progresso = useMemo(() => {
    const itens = [d.nome, d.email, d.tipos.length ? "x" : "", d.objetivo, d.publico, d.problema, d.referencias.some((r) => r.url) ? "x" : "",
      d.identidade, d.estilos.length ? "x" : "", d.essenciais, d.textos, d.prazo, d.orcamento];
    return Math.round((itens.filter((v) => String(v).trim()).length / itens.length) * 100);
  }, [d]);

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
      document.querySelector(".text-destructive")?.closest("label")?.scrollIntoView({ behavior: "smooth", block: "center" });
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

  /* ── Tela de agradecimento ── */
  if (enviado) {
    return (
      <main className="section-dark relative min-h-[100svh]">
        <MarcaDagua />
        <div className="container-wide relative z-10 flex min-h-[100svh] flex-col items-start justify-center py-20">
          <MarcaWeliton className="mb-12 text-sm font-medium text-dark-fg" />
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-primary"><Check className="h-6 w-6 text-primary-foreground" /></div>
            <h1 className="mb-4 text-3xl font-semibold leading-tight text-dark-fg sm:text-5xl">Briefing recebido. Obrigado, {d.nome.split(" ")[0]}!</h1>
            <p className="text-base text-dark-fg/60 sm:text-lg">Vou ler tudo com calma e volto a falar com você em até 2 dias úteis, pelo e-mail ou WhatsApp que você informou.</p>
          </motion.div>
        </div>
      </main>
    );
  }

  const ocupado = etapa !== "";

  return (
    <main className="section-dark relative min-h-[100svh]">
      <MarcaDagua />

      {/* Barra superior com a marca e o progresso */}
      <div className="sticky top-0 z-20 bg-dark-bg/80 backdrop-blur-2xl">
        <div className="container-wide flex items-center justify-between py-4 md:py-5">
          <MarcaWeliton className="text-sm font-medium text-dark-fg" />
          <span className="text-xs text-dark-fg/50">{progresso}% preenchido</span>
        </div>
        <div className="h-px bg-dark-fg/10"><div className="h-px bg-primary transition-all duration-500" style={{ width: `${progresso}%` }} /></div>
      </div>

      <div className="container-wide relative z-10 pb-20 pt-14 sm:pt-20">
        <div className="max-w-3xl">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 text-xs uppercase tracking-[0.2em] text-dark-fg/40">Briefing de projeto</motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
            className="mb-6 text-3xl font-semibold leading-[1.1] text-dark-fg sm:text-4xl md:text-5xl"
          >
            Vamos entender o seu projeto{d.nome ? `, ${d.nome.split(" ")[0]}` : ""}.
          </motion.h1>
          <p className="mb-12 max-w-xl text-base text-dark-fg/60 sm:mb-16">
            Leva uns 10 minutos. Responda do seu jeito: não existe resposta errada, e só os campos com <span className="text-primary">*</span> são obrigatórios.
            O que você escrever fica salvo neste aparelho até o envio.
          </p>

          <form onSubmit={enviar} noValidate className="space-y-14 sm:space-y-16">
            {/* armadilha para robôs */}
            <input type="text" tabIndex={-1} autoComplete="off" value={armadilha} onChange={(e) => setArmadilha(e.target.value)} className="hidden" aria-hidden />

            <Secao n={1} titulo="Sobre você">
              <div className="grid gap-8 sm:grid-cols-2">
                <Texto rotulo="Seu nome" obrigatorio valor={d.nome} onChange={set("nome")} erro={erros.nome} autoComplete="name" />
                <Texto rotulo="E-mail" obrigatorio tipo="email" valor={d.email} onChange={set("email")} erro={erros.email} autoComplete="email" />
                <Texto rotulo="WhatsApp" tipo="tel" valor={d.whatsapp} onChange={set("whatsapp")} placeholder="(86) 9 9999-9999" autoComplete="tel" />
                <Texto rotulo="Empresa ou nome do projeto" valor={d.empresa} onChange={set("empresa")} autoComplete="organization" />
              </div>
              <Texto rotulo="Já tem site ou rede social?" valor={d.siteAtual} onChange={set("siteAtual")} placeholder="Link do site atual ou do Instagram" />
            </Secao>

            <Secao n={2} titulo="O projeto" sub="O que você quer construir e por quê.">
              <Chips rotulo="Que tipo de serviço você procura?" dica="Pode marcar mais de um." multiplo opcoes={TIPOS_SERVICO} valor={d.tipos} onChange={set("tipos")} />
              {d.tipos.includes("Outro") && <Texto rotulo="Qual?" valor={d.tipoOutro} onChange={set("tipoOutro")} />}
              <Area rotulo="Qual é o objetivo principal?" obrigatorio valor={d.objetivo} onChange={set("objetivo")} erro={erros.objetivo}
                placeholder="Ex.: vender mais pelo site, passar mais credibilidade, automatizar o atendimento…" />
            </Secao>

            <Secao n={3} titulo="Público e problema">
              <Area rotulo="Quem é o seu público?" valor={d.publico} onChange={set("publico")} placeholder="Idade, profissão, região, como chegam até você…" />
              <Area rotulo="Que problema o projeto precisa resolver?" valor={d.problema} onChange={set("problema")} placeholder="O que hoje dá trabalho, se perde ou não funciona bem?" />
              <Texto rotulo="Concorrentes que você acompanha" valor={d.concorrentes} onChange={set("concorrentes")} placeholder="Nomes ou links (opcional)" />
            </Secao>

            <Secao n={4} titulo="Referências" sub="Até 3 sites ou apps que você gosta, de qualquer área. Conte o que chamou a sua atenção em cada um.">
              {d.referencias.map((r, i) => (
                <div key={i} className="grid gap-6 rounded-2xl border border-dark-fg/10 p-5 sm:grid-cols-[1fr_1.4fr] sm:p-6">
                  <Texto rotulo={`Referência ${i + 1}`} tipo="url" valor={r.url} onChange={(v) => setRef(i, "url", v)} placeholder="https://" />
                  <Texto rotulo="O que você gostou nela?" valor={r.gostou} onChange={(v) => setRef(i, "gostou", v)} placeholder="As cores, a animação, a forma de mostrar os produtos…" />
                </div>
              ))}
              <Area rotulo="E o que você NÃO gosta?" valor={d.naoGosta} onChange={set("naoGosta")} placeholder="Sites, cores ou estilos que você quer evitar." />
            </Secao>

            <Secao n={5} titulo="Identidade visual">
              <Chips rotulo="Você já tem identidade visual?" opcoes={IDENTIDADE} valor={d.identidade} onChange={set("identidade")} />

              {/* Logomarca */}
              <div>
                <Rotulo dica="PNG, SVG, PDF ou AI, até 10 MB. Se não tiver, pode pular.">Envie sua logomarca</Rotulo>
                <input ref={logoRef} type="file" accept={ARQ_ACCEPT} className="hidden" onChange={(e) => { escolherLogo(e.target.files?.[0]); e.target.value = ""; }} />
                {logo ? (
                  <div className="flex items-center gap-4 rounded-2xl border border-dark-fg/10 p-4">
                    {logoPrevia
                      ? <img src={logoPrevia} alt="Prévia da logomarca" className="h-14 w-14 rounded-lg bg-dark-fg/5 object-contain p-1" />
                      : <FileText className="h-10 w-10 text-dark-fg/50" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-dark-fg">{logo.name}</p>
                      <p className="text-xs text-dark-fg/40">{tamanhoLegivel(logo.size)}</p>
                    </div>
                    <button type="button" onClick={() => setLogo(null)} className="rounded-full p-2 text-dark-fg/50 hover:bg-dark-fg/10 hover:text-dark-fg" aria-label="Remover logomarca"><X className="h-4 w-4" /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => logoRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-dark-fg/20 px-6 py-8 text-sm text-dark-fg/60 transition-colors hover:border-primary hover:text-dark-fg">
                    <ImagePlus className="h-6 w-6" />
                    Escolher arquivo da logomarca
                  </button>
                )}
              </div>

              <div className="grid gap-8 sm:grid-cols-2">
                <Texto rotulo="Cores que você gosta" valor={d.cores} onChange={set("cores")} placeholder="Ex.: azul-marinho e dourado" />
                <Texto rotulo="Cores a evitar" valor={d.coresEvitar} onChange={set("coresEvitar")} />
              </div>
              <Chips rotulo="Que sensação o visual deve passar?" dica="Pode marcar mais de um." multiplo opcoes={ESTILOS} valor={d.estilos} onChange={set("estilos")} />
            </Secao>

            <Secao n={6} titulo="Funcionalidades">
              <Area rotulo="O que é essencial ter?" valor={d.essenciais} onChange={set("essenciais")} placeholder="Ex.: botão de WhatsApp, catálogo, área do cliente, agendamento…" />
              <Area rotulo="O que seria bom ter, se der?" valor={d.desejaveis} onChange={set("desejaveis")} placeholder="Ideias para uma segunda etapa." />
            </Secao>

            <Secao n={7} titulo="Conteúdo e arquivos">
              <Chips rotulo="Textos do site" opcoes={CONTEUDO} valor={d.textos} onChange={set("textos")} />
              <Chips rotulo="Fotos e imagens" opcoes={CONTEUDO} valor={d.imagens} onChange={set("imagens")} />
              <div>
                <Rotulo dica={`Manual da marca, fotos, textos, rascunhos… até ${ARQ_MAX_OUTROS} arquivos de 10 MB.`}>Outros arquivos</Rotulo>
                <input ref={outrosRef} type="file" multiple accept={ARQ_ACCEPT} className="hidden" onChange={(e) => { escolherOutros(e.target.files); e.target.value = ""; }} />
                {outros.length > 0 && (
                  <ul className="mb-3 space-y-2">
                    {outros.map((f, i) => (
                      <li key={i} className="flex items-center gap-3 rounded-xl border border-dark-fg/10 px-4 py-3 text-sm">
                        <Paperclip className="h-4 w-4 shrink-0 text-dark-fg/40" />
                        <span className="min-w-0 flex-1 truncate text-dark-fg">{f.name}</span>
                        <span className="text-xs text-dark-fg/40">{tamanhoLegivel(f.size)}</span>
                        <button type="button" onClick={() => setOutros((x) => x.filter((_, j) => j !== i))} className="rounded-full p-1 text-dark-fg/50 hover:text-dark-fg" aria-label={`Remover ${f.name}`}><X className="h-4 w-4" /></button>
                      </li>
                    ))}
                  </ul>
                )}
                {outros.length < ARQ_MAX_OUTROS && (
                  <button type="button" onClick={() => outrosRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full border border-dark-fg/15 px-4 py-2 text-sm text-dark-fg/70 transition-colors hover:border-dark-fg/40 hover:text-dark-fg">
                    <Paperclip className="h-4 w-4" /> Anexar arquivos
                  </button>
                )}
                {erros.arquivos && <p className="mt-2 text-xs text-destructive">{erros.arquivos}</p>}
              </div>
            </Secao>

            <Secao n={8} titulo="Prazo e investimento">
              <Chips rotulo="Para quando você precisa?" opcoes={PRAZOS} valor={d.prazo} onChange={set("prazo")} />
              {d.prazo === "Tenho uma data específica" && <Texto rotulo="Qual data e por quê?" valor={d.prazoData} onChange={set("prazoData")} placeholder="Ex.: 15/03, lançamento da loja" />}
              <Chips rotulo="Faixa de investimento" dica="Ajuda a propor a solução certa para o seu momento." opcoes={ORCAMENTOS} valor={d.orcamento} onChange={set("orcamento")} />
              <Texto rotulo="Quem aprova as decisões do projeto?" valor={d.aprovador} onChange={set("aprovador")} placeholder="Você, um sócio, a diretoria…" />
              <Area rotulo="Algo mais que eu deva saber?" valor={d.observacoes} onChange={set("observacoes")} linhas={4} />
            </Secao>

            <div className="border-t border-dark-fg/10 pt-10">
              {erros.geral && <p role="alert" className="mb-4 text-sm text-destructive">{erros.geral}</p>}
              <button type="submit" disabled={ocupado}
                className="inline-flex items-center gap-3 rounded-full bg-primary px-8 py-4 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60">
                {ocupado && <Loader2 className="h-4 w-4 animate-spin" />}
                {etapa === "arquivos" ? "Enviando arquivos…" : etapa === "salvando" ? "Enviando…" : "Enviar briefing"}
              </button>
              <p className="mt-4 text-xs text-dark-fg/40">Suas respostas ficam só comigo e são usadas apenas para preparar a proposta.</p>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
