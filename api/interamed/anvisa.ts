// api/interamed/anvisa.ts — busca nomes de medicamentos (lista pública da ANVISA) para o autocompletar.
// GET /api/interamed/anvisa?q=nome  → [{ NOME_PRODUTO, PRINCIPIO_ATIVO }]
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { criarLimite, erro, ipDe, prepararResposta } from "./_util.js";

const limite = criarLimite(60, 60_000);

type MedicamentoANVISA = { NOME_PRODUTO: string; PRINCIPIO_ATIVO: string };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  prepararResposta(res);
  if (req.method !== "GET") return erro(res, 405, "Método não permitido.");
  if (limite(ipDe(req))) return erro(res, 429, "Muitas buscas em pouco tempo. Aguarde um minuto.");

  const q = String(req.query.q ?? "").trim();
  if (q.length < 3 || q.length > 80) return res.status(200).json([]);

  try {
    const r = await fetch(`https://api-medicamentos-anvisa.vercel.app/${encodeURIComponent(q)}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return res.status(200).json([]);
    const data = await r.json();
    const lista: MedicamentoANVISA[] = Array.isArray(data)
      ? data.slice(0, 50).map((m: Partial<MedicamentoANVISA>) => ({
          NOME_PRODUTO: String(m?.NOME_PRODUTO ?? ""),
          PRINCIPIO_ATIVO: String(m?.PRINCIPIO_ATIVO ?? ""),
        }))
      : [];
    return res.status(200).json(lista);
  } catch (e) {
    // Sem o nome buscado no log
    console.error("[interamed/anvisa] falhou:", e instanceof Error ? e.name : "erro");
    return res.status(200).json([]);
  }
}
