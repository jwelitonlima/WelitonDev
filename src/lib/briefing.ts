// src/lib/briefing.ts — opções e tipos do briefing de clientes (/briefing e /admin-briefing).

export const TIPOS_SERVICO = [
  "Site institucional",
  "Landing page",
  "Loja virtual",
  "Sistema / web app",
  "App mobile",
  "Dashboard / dados",
  "Automação / IA",
  "Outro",
] as const;

export const ESTILOS = ["Moderno", "Minimalista", "Sofisticado", "Tecnológico", "Corporativo", "Divertido", "Acolhedor", "Ousado", "Outro"] as const;

export const IDENTIDADE = ["Sim, completa", "Só a logomarca", "Ainda não tenho", "Outro"] as const;

export const CONTEUDO = ["Já tenho", "Tenho uma parte", "Preciso que seja criado", "Outro"] as const;

export const PRAZOS = ["Sem pressa", "Até 1 mês", "1 a 2 meses", "2 a 3 meses", "Outro"] as const;

export const ORCAMENTOS = [
  "Até R$ 1.500",
  "R$ 1.500 a R$ 3.000",
  "R$ 3.000 a R$ 6.000",
  "R$ 6.000 a R$ 12.000",
  "Acima de R$ 12.000",
  "Ainda não sei",
  "Outro",
] as const;

/** Listas que têm a opção "Outro" com campo livre. */
export type CampoOutro = "tipos" | "estilos" | "identidade" | "textos" | "imagens" | "prazo" | "orcamento";

export type Referencia = { url: string; gostou: string };

export type BriefingDados = {
  nome: string;
  email: string;
  whatsapp: string;
  empresa: string;
  siteAtual: string;
  tipos: string[];
  objetivo: string;
  publico: string;
  problema: string;
  concorrentes: string;
  referencias: Referencia[];
  naoGosta: string;
  identidade: string;
  cores: string;
  coresEvitar: string;
  estilos: string[];
  essenciais: string;
  desejaveis: string;
  textos: string;
  imagens: string;
  prazo: string;
  orcamento: string;
  aprovador: string;
  observacoes: string;
  outros: Partial<Record<CampoOutro, string>>; // texto escrito quando o cliente marca "Outro"
};

export type BriefingArquivo = { path: string; nome: string; tipo: string; tamanho: number; logo: boolean };

export const BRIEFING_VAZIO: BriefingDados = {
  nome: "", email: "", whatsapp: "", empresa: "", siteAtual: "",
  tipos: [], objetivo: "",
  publico: "", problema: "", concorrentes: "",
  referencias: [{ url: "", gostou: "" }, { url: "", gostou: "" }, { url: "", gostou: "" }],
  naoGosta: "",
  identidade: "", cores: "", coresEvitar: "", estilos: [],
  essenciais: "", desejaveis: "",
  textos: "", imagens: "",
  prazo: "", orcamento: "", aprovador: "", observacoes: "",
  outros: {},
};

/** Valor de uma lista com o "Outro" trocado pelo que o cliente escreveu. */
export function comOutro(d: BriefingDados, campo: CampoOutro): string {
  const v = d[campo] as string | string[];
  const lista = Array.isArray(v) ? v : v ? [v] : [];
  const texto = d.outros?.[campo]?.trim();
  return lista.map((x) => (x === "Outro" ? (texto ? `Outro: ${texto}` : "Outro") : x)).join(", ");
}

// Arquivos aceitos (o bucket do Supabase confere de novo)
export const ARQ_MAX_BYTES = 10 * 1024 * 1024;
export const ARQ_MAX_OUTROS = 5;
export const ARQ_ACCEPT = ".png,.jpg,.jpeg,.webp,.svg,.gif,.pdf,.zip,.ai,.eps,.psd,.doc,.docx,.txt";

export function tamanhoLegivel(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** Texto corrido do briefing, para colar numa proposta ou mandar para uma IA. */
export function resumoBriefing(d: BriefingDados, arquivos: BriefingArquivo[] = [], enviadoEm?: string): string {
  const l: string[] = [];
  const add = (rotulo: string, valor?: string | null) => { if (valor && valor.trim()) l.push(`${rotulo}: ${valor.trim()}`); };
  const tit = (t: string) => { l.push("", `## ${t}`); };

  l.push(`# Briefing — ${d.nome}${d.empresa ? ` (${d.empresa})` : ""}`);
  if (enviadoEm) l.push(`Enviado em ${new Date(enviadoEm).toLocaleString("pt-BR", { timeZone: "America/Fortaleza" })}`);

  tit("Contato");
  add("Nome", d.nome); add("E-mail", d.email); add("WhatsApp", d.whatsapp); add("Empresa / projeto", d.empresa); add("Site atual", d.siteAtual);

  tit("Projeto");
  add("Tipo de serviço", comOutro(d, "tipos")); add("Objetivo", d.objetivo);

  tit("Público e problema");
  add("Público-alvo", d.publico); add("Problema a resolver", d.problema); add("Concorrentes", d.concorrentes);

  tit("Referências");
  const refs = d.referencias.filter((r) => r.url.trim() || r.gostou.trim());
  if (refs.length) refs.forEach((r, i) => l.push(`${i + 1}. ${r.url.trim() || "(sem link)"}${r.gostou.trim() ? ` — gostou: ${r.gostou.trim()}` : ""}`));
  else l.push("Nenhuma referência enviada.");
  add("Não gosta", d.naoGosta);

  tit("Visual");
  add("Identidade visual", comOutro(d, "identidade")); add("Cores preferidas", d.cores); add("Cores a evitar", d.coresEvitar); add("Estilo", comOutro(d, "estilos"));

  tit("Funcionalidades");
  add("Essenciais", d.essenciais); add("Desejáveis", d.desejaveis);

  tit("Conteúdo");
  add("Textos", comOutro(d, "textos")); add("Imagens", comOutro(d, "imagens"));

  tit("Prazo e investimento");
  add("Prazo", comOutro(d, "prazo"));
  add("Faixa de orçamento", comOutro(d, "orcamento")); add("Quem aprova", d.aprovador);

  if (arquivos.length) {
    tit("Arquivos");
    arquivos.forEach((a) => l.push(`- ${a.logo ? "[logomarca] " : ""}${a.nome} (${tamanhoLegivel(a.tamanho)})`));
  }
  if (d.observacoes.trim()) { tit("Observações"); l.push(d.observacoes.trim()); }
  return l.join("\n").trim();
}
