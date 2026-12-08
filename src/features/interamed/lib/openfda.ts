// src/features/interamed/lib/openfda.ts
// Consulta complementar às bulas da OpenFDA (EUA). Usada só quando o par NÃO está na base local.
// A gravidade é uma ESTIMATIVA por palavras-chave do trecho da bula, não uma classificação oficial.
import { NOME_EN, canonicalizar } from "./meds.js";

export type DDInterInteraction = {
  drugA: string;
  drugB: string;
  severity: "Major" | "Moderate" | "Minor" | "Unknown";
  description?: string;
  mechanism?: string;
  evidenceLevel?: string;
};

const OPENFDA_BASE = "https://api.fda.gov/drug/label.json";

/** A OpenFDA só tem bulas em inglês: "Varfarina" precisa virar "warfarin". */
export function nomeParaFda(nome: string): string {
  const canon = canonicalizar(nome);
  return (NOME_EN[canon] ?? canon).toLowerCase();
}

/** Classifica a gravidade olhando SÓ o trecho da bula que fala do par, não a bula inteira. */
export function classificarGravidade(trecho: string): "Major" | "Moderate" | "Minor" {
  const t = trecho.toLowerCase();
  if (t.includes("contraindicated") || t.includes("avoid concomitant use") || t.includes("should not be")) {
    return "Major";
  }
  if (t.includes("monitor") || t.includes("caution")) return "Moderate";
  return "Minor";
}

/** Baixa a seção "drug interactions" da bula de um fármaco (texto em minúsculas) ou null. */
export async function buscarTextoBula(nome: string): Promise<string | null> {
  try {
    const nomeEn = nomeParaFda(nome);
    const query = encodeURIComponent(`openfda.generic_name:"${nomeEn}" OR openfda.brand_name:"${nomeEn}"`);
    const res = await fetch(`${OPENFDA_BASE}?search=${query}&limit=1`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    const label = data?.results?.[0];
    if (!label) return null;
    return (label.drug_interactions || []).join(" ").toLowerCase();
  } catch {
    return null;
  }
}

/** Procura o fármaco B no texto da bula de A e estima a gravidade pelo trecho em volta. */
export function procurarParNaBula(drugA: string, drugB: string, textoBulaA: string | null): DDInterInteraction | null {
  if (!textoBulaA) return null;
  const nomeB = nomeParaFda(drugB);
  const escaped = nomeB.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`\\b${escaped}\\b`).exec(textoBulaA);
  if (!match) return null;

  const start = Math.max(0, match.index - 150);
  const end = Math.min(textoBulaA.length, match.index + nomeB.length + 200);
  const snippet = textoBulaA.substring(start, end).trim();

  return {
    drugA,
    drugB,
    severity: classificarGravidade(snippet),
    description: `Interação detectada na bula de ${drugA} (OpenFDA): "...${snippet}..."`,
    evidenceLevel: "Estimativa pela bula (OpenFDA)",
  };
}
