// src/features/interamed/lib/interactions.ts
// Cadeia por par: base local -> OpenFDA (estimativa) -> "não verificada".
// Roda no servidor (api/interamed/interactions.ts). Cada bula é baixada UMA vez por pedido,
// e não uma vez por par: 30 remédios = no máximo 30 consultas à OpenFDA, e não 870.
import { checkLocalInteractions } from "./localInteractions.js";
import { mergeInteraction, type InteractionResult } from "./mergeInteractions.js";
import { buscarTextoBula, procurarParNaBula } from "./openfda.js";

/** Combinações n escolhe 2. */
export function pairCount(n: number): number {
  return (n * (n - 1)) / 2;
}

type BuscarBula = (nome: string) => Promise<string | null>;

export async function checkInteractions(meds: string[], buscarBula: BuscarBula = buscarTextoBula): Promise<InteractionResult[]> {
  if (!Array.isArray(meds) || meds.length < 2) return [];

  const pares: Array<[string, string]> = [];
  for (let i = 0; i < meds.length; i++) {
    for (let j = i + 1; j < meds.length; j++) pares.push([meds[i]!, meds[j]!]);
  }

  // Bulas só dos remédios que aparecem em algum par fora da base local
  const locais = new Map(pares.map(([a, b]) => [`${a}|${b}`, checkLocalInteractions(a, b)]));
  const precisaBula = new Set<string>();
  for (const [a, b] of pares) {
    if (!locais.get(`${a}|${b}`)) { precisaBula.add(a); precisaBula.add(b); }
  }
  const bulas = new Map<string, string | null>();
  await Promise.all([...precisaBula].map(async (m) => { bulas.set(m, await buscarBula(m)); }));

  return pares.map(([a, b]) => {
    const local = locais.get(`${a}|${b}`) ?? null;
    if (local) return mergeInteraction(a, b, null, local);
    // Bidirecional: procura B na bula de A; se não achar, A na bula de B (mantendo a ordem do par)
    const fda =
      procurarParNaBula(a, b, bulas.get(a) ?? null) ??
      (() => {
        const r = procurarParNaBula(b, a, bulas.get(b) ?? null);
        return r ? { ...r, drugA: a, drugB: b } : null;
      })();
    return mergeInteraction(a, b, fda, null);
  });
}
