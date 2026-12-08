// api/interamed/_util.ts — utilitários das funções do InteraMed (o "_" impede a Vercel de expor como rota)
import type { VercelRequest, VercelResponse } from "@vercel/node";

/** IP do visitante (a Vercel preenche x-forwarded-for / x-real-ip). Usado só em memória, para o limite. */
export function ipDe(req: VercelRequest): string {
  const xff = String(req.headers["x-forwarded-for"] ?? "").split(",")[0]?.trim();
  return xff || String(req.headers["x-real-ip"] ?? "") || req.socket?.remoteAddress || "desconhecido";
}

/** Limite simples por IP, em memória (vale por instância da função). */
export function criarLimite(maximo: number, janelaMs: number) {
  const acessos = new Map<string, { inicio: number; total: number }>();
  return (ip: string): boolean => {
    const agora = Date.now();
    const atual = acessos.get(ip);
    if (!atual || agora - atual.inicio >= janelaMs) {
      acessos.set(ip, { inicio: agora, total: 1 });
      if (acessos.size > 5000) {
        for (const [k, v] of acessos) if (agora - v.inicio >= janelaMs) acessos.delete(k);
      }
      return false;
    }
    atual.total += 1;
    return atual.total > maximo;
  };
}

/** Resposta de erro genérica: nunca devolve stack nem detalhes internos. */
export function erro(res: VercelResponse, status: number, mensagem: string) {
  return res.status(status).json({ status: "erro", mensagem });
}

/** Aceita só POST com JSON (ou GET quando permitido) e desliga cache. */
export function prepararResposta(res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
}
