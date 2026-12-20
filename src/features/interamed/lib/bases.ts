// src/features/interamed/lib/bases.ts — bases ampliadas, usadas SÓ no servidor (api/interamed/*).
//  • ANVISA (dados abertos, registros ativos): nome comercial → princípio(s) ativo(s). Ex.: "Rivotril" → "Clonazepam".
//  • DDInter 2.0 (CC BY-NC-SA 4.0): pares de fármacos com gravidade Major/Moderate/Minor.
// Os arquivos de dados (../data/*.js) são carregados sob demanda, uma vez por instância da função.
import { NOME_EN, canonicalizar, MEDS, stripAcentos, type Severity } from "./meds.js";

type Produto = { nome: string; principios: string[] };
type Anvisa = { principios: string[]; produtos: Map<string, Produto>; principiosNorm: Set<string> };
type DDInter = { nomes: string[]; porNome: Map<string, number>; porChave: Map<string, number | null>; pares: Map<string, string> };

let anvisa: Anvisa | null = null;
let ddinter: DDInter | null = null;

export async function carregarBases(): Promise<void> {
  if (!anvisa) {
    const m = await import("../data/anvisa.js");
    const principios = m.PRINCIPIOS.split("\n");
    const produtos = new Map<string, Produto>();
    for (const linha of m.PRODUTOS.split("\n")) {
      const [nome, ids] = linha.split("\t");
      if (nome && ids) produtos.set(stripAcentos(nome), { nome, principios: ids.split(",").map((i) => principios[Number(i)]!) });
    }
    anvisa = { principios, produtos, principiosNorm: new Set(principios.map(stripAcentos)) };
  }
  if (!ddinter) {
    const m = await import("../data/ddinter.js");
    const nomes = m.NOMES.split("\n");
    const porNome = new Map(nomes.map((n, i) => [n.toLowerCase(), i] as const));
    const porChave = new Map<string, number | null>();
    nomes.forEach((n, i) => {
      const k = chaveFonetica(n);
      // Chave repetida = ambígua: não usa
      porChave.set(k, porChave.has(k) ? null : i);
    });
    const pares = new Map<string, string>();
    for (let p = 0; p + 7 <= m.PARES.length; p += 7) {
      pares.set(`${parseInt(m.PARES.slice(p, p + 3), 36)}|${parseInt(m.PARES.slice(p + 3, p + 6), 36)}`, m.PARES[p + 6]!);
    }
    ddinter = { nomes, porNome, porChave, pares };
  }
}

/** Para comparar nomes em PT e EN: "Fenitoína" e "Phenytoin" viram "fenitoin"; "Varfarina" e "Warfarin" viram "varfarin". */
export function chaveFonetica(s: string): string {
  return stripAcentos(s)
    .replace(/\b(acido|acid)\b/g, "")
    .replace(/[^a-z]/g, "")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/ch/g, "c")
    .replace(/y/g, "i")
    .replace(/w/g, "v")
    .replace(/k/g, "c")
    .replace(/(.)\1+/g, "$1")
    .replace(/[aeo]+$/, "");
}

const titulo = (s: string) => s.replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());

// Sais e hidratos que não mudam o princípio ativo (mesma lista do build_data.py, resumida)
const SAIS = /\b(cloridrato|dicloridrato|bromidrato|sulfato|fosfato|maleato|mesilato|besilato|succinato|tartarato|citrato|fumarato|hiclato|sodic[oa]|potassic[oa]|calcic[oa]|magnesic[oa]|monoidratad[oa]|di-hidratad[oa]|tri-hidratad[oa]|anidr[oa]|de|do|da)\b/g;

/**
 * Princípios ativos de um nome digitado ou lido na receita.
 * Ordem: base própria (MEDS/sinônimos) → produto registrado na ANVISA → princípio da ANVISA → o próprio nome.
 * Ex.: "Rivotril" → ["Clonazepam"]; "Losartana Potássica + Hidroclorotiazida" → ["Losartana", "Hidroclorotiazida"].
 */
export function principiosDe(nome: string): string[] {
  const n = stripAcentos(nome).replace(/\s+/g, " ").trim();
  const daBase = MEDS.find((m) => stripAcentos(m) === n);
  if (daBase) return [daBase];
  // Produto registrado: traz todos os componentes (ex.: associações em dose fixa)
  const doProduto = anvisa?.produtos.get(n);
  if (doProduto) return [...new Set(doProduto.principios.map((p) => canonicalizar(titulo(p))))];
  const canon = canonicalizar(nome);
  if (MEDS.includes(canon)) return [canon];
  const limpo = n.replace(SAIS, " ").replace(/\s+/g, " ").trim();
  if (limpo && anvisa?.principiosNorm.has(limpo)) return [canonicalizar(titulo(limpo))];
  // "Losartana, Hidroclorotiazida" ou "Paracetamol + Cafeína": resolve cada parte
  const partes = nome.split(/\s*(?:,|\+)\s*/).filter(Boolean);
  if (partes.length > 1) return [...new Set(partes.flatMap((p) => principiosDe(p)))];
  return [nome];
}

// Nomes em que a tabela NOME_EN (padrão OpenFDA/USAN) difere do nome usado no DDInter
const EN_DDINTER: Record<string, string> = {
  aspirin: "acetylsalicylic acid",
  albuterol: "salbutamol",
  medroxyprogesterone: "medroxyprogesterone acetate",
  penicillin: "benzylpenicillin",
};

/** Índice do fármaco no DDInter, ou null se não houver correspondência segura. */
function indiceDDInter(principio: string): number | null {
  if (!ddinter) return null;
  const en = NOME_EN[canonicalizar(principio)];
  if (en) {
    const i = ddinter.porNome.get(EN_DDINTER[en] ?? en);
    if (i !== undefined) return i;
  }
  const exato = ddinter.porNome.get(principio.toLowerCase());
  if (exato !== undefined) return exato;
  return ddinter.porChave.get(chaveFonetica(en ?? principio)) ?? null;
}

export function nomeDDInter(principio: string): string | null {
  const i = indiceDDInter(principio);
  return i === null || !ddinter ? null : ddinter.nomes[i]!;
}

export type ResultadoDDInter = {
  severity: Exclude<Severity, "nenhuma" | "semdado">;
  nomeA: string;
  nomeB: string;
};

const GRAVIDADE: Record<string, ResultadoDDInter["severity"]> = { M: "grave", m: "moderada", n: "leve" };

/** Procura o par no DDInter 2.0 (a ordem não importa). */
export function procurarParDDInter(a: string, b: string): ResultadoDDInter | null {
  if (!ddinter) return null;
  const ia = indiceDDInter(a);
  const ib = indiceDDInter(b);
  if (ia === null || ib === null || ia === ib) return null;
  const [x, y] = ia < ib ? [ia, ib] : [ib, ia];
  const g = ddinter.pares.get(`${x}|${y}`);
  if (!g) return null;
  return { severity: GRAVIDADE[g]!, nomeA: ddinter.nomes[ia]!, nomeB: ddinter.nomes[ib]! };
}

/** Busca local na lista da ANVISA para o autocompletar: produtos e princípios que começam/contêm o texto. */
export function buscarNaAnvisa(q: string, limite = 50): Array<{ NOME_PRODUTO: string; PRINCIPIO_ATIVO: string }> {
  if (!anvisa) return [];
  const t = stripAcentos(q).replace(/\s+/g, " ").trim();
  if (t.length < 3) return [];
  const comeca: Array<{ NOME_PRODUTO: string; PRINCIPIO_ATIVO: string }> = [];
  const contem: typeof comeca = [];
  for (const [chave, produto] of anvisa.produtos) {
    const i = chave.indexOf(t);
    if (i < 0) continue;
    const item = { NOME_PRODUTO: produto.nome, PRINCIPIO_ATIVO: produto.principios.join(", ") };
    (i === 0 ? comeca : contem).push(item);
    if (comeca.length >= limite) break;
  }
  return [...comeca, ...contem].slice(0, limite);
}
