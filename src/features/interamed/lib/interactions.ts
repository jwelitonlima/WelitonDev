// src/features/interamed/lib/interactions.ts
// Cadeia por par: base local curada -> DDInter 2.0 -> OpenFDA (estimativa) -> "não verificada".
// Roda no servidor (api/interamed/interactions.ts). Cada bula é baixada UMA vez por pedido,
// e não uma vez por par: 30 remédios = no máximo 30 consultas à OpenFDA, e não 870.
// Nomes comerciais viram princípios ativos pela lista da ANVISA (ex.: Rivotril -> Clonazepam);
// associações (ex.: Losartana + Hidroclorotiazida) são avaliadas componente a componente.
import { carregarBases, principiosDe, procurarParDDInter } from "./bases.js";
import { checkLocalInteractions, type LocalInteraction } from "./localInteractions.js";
import { mergeInteraction, type InteractionResult } from "./mergeInteractions.js";
import { buscarTextoBula, procurarParNaBula, type DDInterInteraction } from "./openfda.js";

/** Combinações n escolhe 2. */
export function pairCount(n: number): number {
  return (n * (n - 1)) / 2;
}

type BuscarBula = (nome: string) => Promise<string | null>;

const PESO: Record<string, number> = { grave: 3, Major: 3, moderada: 2, Moderate: 2, leve: 1, Minor: 1 };
const peso = (s: string) => PESO[s] ?? 0;

const FONTE_LOCAL = "Fonte: base local curada (bulas e literatura)";
const FONTE_DDINTER = "Fonte: DDInter 2.0 (ddinter2.scbdd.com, CC BY-NC-SA 4.0)";
const FONTE_OPENFDA = "Fonte: estimativa pela bula da OpenFDA (não é classificação oficial)";

/** "Rivotril (clonazepam)" quando o nome digitado não é o próprio princípio ativo. */
function rotulo(nome: string, comps: string[], comp: string): string {
  return comps.length === 1 && comps[0] === nome ? nome : `${nome} (${comp.toLowerCase()})`;
}

export async function checkInteractions(meds: string[], buscarBula: BuscarBula = buscarTextoBula): Promise<InteractionResult[]> {
  if (!Array.isArray(meds) || meds.length < 2) return [];
  await carregarBases();

  const comps = new Map(meds.map((m) => [m, principiosDe(m)] as const));
  const pares: Array<[string, string]> = [];
  for (let i = 0; i < meds.length; i++) {
    for (let j = i + 1; j < meds.length; j++) pares.push([meds[i]!, meds[j]!]);
  }

  // 1) Base local e 2) DDInter, componente a componente; fica a combinação mais grave
  type Achado =
    | { tipo: "local"; local: LocalInteraction; ca: string; cb: string }
    | { tipo: "ddinter"; severity: LocalInteraction["severity"]; ca: string; cb: string; nomeA: string; nomeB: string };
  const achados = new Map<string, Achado | null>();
  for (const [a, b] of pares) {
    let melhorLocal: Achado | null = null;
    let melhorDD: Achado | null = null;
    for (const ca of comps.get(a)!) {
      for (const cb of comps.get(b)!) {
        const l = checkLocalInteractions(ca, cb);
        if (l && (!melhorLocal || peso(l.severity) > peso((melhorLocal as { local: LocalInteraction }).local.severity))) {
          melhorLocal = { tipo: "local", local: l, ca, cb };
        }
        const d = procurarParDDInter(ca, cb);
        if (d && (!melhorDD || peso(d.severity) > peso((melhorDD as { severity: string }).severity))) {
          melhorDD = { tipo: "ddinter", severity: d.severity, ca, cb, nomeA: d.nomeA, nomeB: d.nomeB };
        }
      }
    }
    // A base curada tem prioridade sobre o DDInter
    achados.set(`${a}|${b}`, melhorLocal ?? melhorDD);
  }

  // 3) Bulas só dos componentes que aparecem em algum par sem resposta nas bases
  const precisaBula = new Set<string>();
  for (const [a, b] of pares) {
    if (!achados.get(`${a}|${b}`)) for (const c of [...comps.get(a)!, ...comps.get(b)!]) precisaBula.add(c);
  }
  const bulas = new Map<string, string | null>();
  await Promise.all([...precisaBula].map(async (c) => { bulas.set(c, await buscarBula(c)); }));

  return pares.map(([a, b]) => {
    const ca = comps.get(a)!;
    const cb = comps.get(b)!;
    const achado = achados.get(`${a}|${b}`) ?? null;

    if (achado?.tipo === "local") {
      const r = mergeInteraction(a, b, null, achado.local);
      const via = ca.length > 1 || cb.length > 1 || ca[0] !== a || cb[0] !== b
        ? ` (componentes: ${rotulo(a, ca, achado.ca)} + ${rotulo(b, cb, achado.cb)})`
        : "";
      return { ...r, description: r.description + via, sourceLabel: FONTE_LOCAL };
    }

    if (achado?.tipo === "ddinter") {
      const nomeGrav = { grave: "Grave (Major)", moderada: "Moderada (Moderate)", leve: "Leve (Minor)" }[achado.severity];
      return {
        drugA: a,
        drugB: b,
        severity: achado.severity,
        description: `Interação registrada no DDInter 2.0 entre ${achado.nomeA} e ${achado.nomeB}: gravidade ${nomeGrav}.` +
          (ca.length > 1 || cb.length > 1 || ca[0] !== a || cb[0] !== b
            ? ` Componentes avaliados: ${rotulo(a, ca, achado.ca)} + ${rotulo(b, cb, achado.cb)}.`
            : ""),
        recommendation: "Confirmar o mecanismo e a conduta com o farmacêutico ou na bula antes de administrar.",
        source: "ddinter2",
        sourceLabel: FONTE_DDINTER,
        confidence: "media",
        evidenceLevel: "DDInter 2.0",
      } satisfies InteractionResult;
    }

    // Bidirecional: procura B na bula de A; se não achar, A na bula de B. Fica o trecho mais grave.
    let fda: DDInterInteraction | null = null;
    for (const x of ca) {
      for (const y of cb) {
        const r =
          procurarParNaBula(x, y, bulas.get(x) ?? null) ??
          procurarParNaBula(y, x, bulas.get(y) ?? null);
        if (r && (!fda || peso(r.severity) > peso(fda.severity))) fda = r;
      }
    }
    const r = mergeInteraction(a, b, fda ? { ...fda, drugA: a, drugB: b } : null, null);
    return fda ? { ...r, sourceLabel: FONTE_OPENFDA } : r;
  });
}
