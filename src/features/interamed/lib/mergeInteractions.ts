// src/features/interamed/lib/mergeInteractions.ts
import type { DDInterInteraction } from "./openfda.js";
import type { LocalInteraction } from "./localInteractions.js";

export type InteractionSeverity =
  | "grave"
  | "moderada"
  | "leve"
  | "sem_interacao"
  | "nao_verificada";

export type InteractionResult = {
  drugA: string;
  drugB: string;
  severity: InteractionSeverity;
  description: string;
  recommendation?: string;
  /** "ddinter" = estimativa pela bula da OpenFDA (nome antigo mantido); "ddinter2" = base DDInter 2.0. */
  source: "ddinter" | "ddinter2" | "local" | "nenhuma";
  /** Texto da fonte exibido no card (ex.: "Fonte: DDInter 2.0"). */
  sourceLabel?: string;
  confidence: "alta" | "media" | "baixa";
  mechanism?: string;
  evidenceLevel?: string;
};

export function mergeInteraction(
  drugA: string,
  drugB: string,
  ddinter: DDInterInteraction | null,
  local: LocalInteraction | null
): InteractionResult {
  // 1. API (DDInter) tem prioridade
  if (ddinter && ddinter.severity !== "Unknown") {
    return {
      drugA,
      drugB,
      severity: mapDDInterSeverity(ddinter.severity),
      description: ddinter.description ?? "Interação identificada nas bases internacionais.",
      recommendation: "Consultar protocolo institucional.",
      source: "ddinter",
      confidence: ddinter.evidenceLevel ? "alta" : "media",
      mechanism: ddinter.mechanism,
      evidenceLevel: ddinter.evidenceLevel,
    };
  }

  // 2. Base local (meds.ts)
  if (local) {
    return {
      drugA,
      drugB,
      severity: local.severity,
      description: local.description,
      recommendation: local.recommendation,
      source: "local",
      confidence: "media",
    };
  }

  // 3. Fallback
  return {
    drugA,
    drugB,
    severity: "nao_verificada",
    description: "Nenhuma interação conhecida nas bases consultadas.",
    recommendation: "Consultar o farmacêutico. A ausência de dados não garante segurança.",
    source: "nenhuma",
    confidence: "baixa",
  };
}

function mapDDInterSeverity(
  s: DDInterInteraction["severity"]
): InteractionSeverity {
  if (s === "Major") return "grave";
  if (s === "Moderate") return "moderada";
  if (s === "Minor") return "leve";
  return "nao_verificada";
}