// src/features/interamed/services/api.ts — chamadas às funções da Vercel em /api/interamed/*
import type { InteractionResult } from "../lib/mergeInteractions";

export type MedicamentoANVISA = { NOME_PRODUTO: string; PRINCIPIO_ATIVO: string };

type Resposta<T> = ({ status: "sucesso" } & T) | { status: "erro"; mensagem: string };

async function postJson<T>(url: string, body: unknown): Promise<Resposta<T>> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  try {
    return (await r.json()) as Resposta<T>;
  } catch {
    return { status: "erro", mensagem: "Serviço indisponível no momento." };
  }
}

export async function buscarMedicamentosANVISA(nome: string): Promise<MedicamentoANVISA[]> {
  if (!nome || nome.length < 3) return [];
  try {
    const r = await fetch(`/api/interamed/anvisa?q=${encodeURIComponent(nome)}`);
    if (!r.ok) return [];
    const data = await r.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function verificarInteracoes(medicamentos: string[]): Promise<InteractionResult[]> {
  const r = await postJson<{ interacoes: InteractionResult[] }>("/api/interamed/interactions", { medicamentos });
  if (r.status === "erro") throw new Error(r.mensagem);
  return r.interacoes ?? [];
}

export async function lerReceitaComIA(imageBase64: string, mimeType: "image/jpeg" | "image/png" | "image/webp") {
  return postJson<{ medicamentos: string[] }>("/api/interamed/ocr", { imageBase64, mimeType });
}
