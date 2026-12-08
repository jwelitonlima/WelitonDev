// api/interamed/interactions.ts — verifica as interações entre todos os pares da lista.
// Base local curada primeiro; fora dela, estimativa pela bula da OpenFDA. Sem logs com nomes de remédios.
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { checkInteractions } from "../../src/features/interamed/lib/interactions.js";
import { criarLimite, erro, ipDe, prepararResposta } from "./_util.js";

export const config = { maxDuration: 30 };

const schema = z.object({
  medicamentos: z.array(z.string().trim().min(1).max(80)).min(2).max(30),
});

const limite = criarLimite(30, 60_000);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  prepararResposta(res);
  if (req.method !== "POST") return erro(res, 405, "Método não permitido.");
  if (limite(ipDe(req))) return erro(res, 429, "Muitas verificações em pouco tempo. Aguarde um minuto.");

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return erro(res, 400, "Envie de 2 a 30 medicamentos, cada um com até 80 caracteres.");

  try {
    // Remove repetidos sem mudar a ordem
    const meds = [...new Set(parsed.data.medicamentos)];
    const interacoes = await checkInteractions(meds);
    return res.status(200).json({ status: "sucesso", interacoes });
  } catch (e) {
    console.error("[interamed/interactions] falha:", e instanceof Error ? e.name : "erro");
    return erro(res, 500, "Não foi possível verificar as interações no momento.");
  }
}
