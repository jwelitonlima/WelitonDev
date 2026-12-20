// api/interamed/ocr.ts — lê a foto da receita com um modelo de visão da Groq e devolve os nomes encontrados.
// Segurança: valida tamanho e tipo da imagem, nada da receita vai para os logs.
// Limites (contados no Supabase, valem para todas as instâncias): 10/min e 40/dia por IP, 300/dia no total.
// O teto diário total protege a cota da chave da Groq mesmo se alguém trocar de IP.
// Variáveis na Vercel: GROQ_API_KEY; opcional GROQ_OCR_MODEL (padrão abaixo).
// O Llama 4 Scout saiu da Groq (a API responde 404); o Qwen 3.8 aceita imagem.
const MODELO_OCR = process.env.GROQ_OCR_MODEL || "qwen/qwen3.8-27b";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { carregarBases, principiosDe } from "../../src/features/interamed/lib/bases.js";
import { criarLimite, erro, ipDe, prepararResposta } from "./_util.js";
import { hashDoIp, hojeBR, passouDoLimite } from "../_limite.js";

export const config = { maxDuration: 30 };

// A Vercel aceita até ~4,5 MB no corpo do pedido; o app já reduz a foto para 1200 px (≈ 200–400 KB).
const MAX_BASE64_CHARS = 4 * 1024 * 1024;

const schema = z.object({
  imageBase64: z
    .string()
    .min(1)
    .max(MAX_BASE64_CHARS)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
});

const limite = criarLimite(10, 60_000);

const PROMPT_SISTEMA = `Você é um OCR de receitas médicas. Sua tarefa é ler a imagem INTEIRA, de cima para baixo, e retornar os medicamentos.
Você NÃO TRADUZ para inglês.
Se ler "Cloridrato de Amiodarona", retorne "Amiodarona".
Se ler "Dipirona Sódica", retorne "Dipirona".
Se ler "Dipirona", retorne "Dipirona".
Retorne o JSON: { "medicamentos": ["...", "..."] }`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  prepararResposta(res);
  if (req.method !== "POST") return erro(res, 405, "Método não permitido.");
  if (limite(ipDe(req))) return erro(res, 429, "Muitas leituras em pouco tempo. Aguarde um minuto e tente de novo.");

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return erro(res, 400, "Imagem inválida ou grande demais.");

  // Limites no banco só depois de validar a imagem, para pedido inválido não gastar a cota do visitante.
  const ip = hashDoIp(ipDe(req));
  const hoje = hojeBR();
  if (await passouDoLimite(`ocr:min:${ip}`, 10, 60)) {
    return erro(res, 429, "Muitas leituras em pouco tempo. Aguarde um minuto e tente de novo.");
  }
  if (await passouDoLimite(`ocr:dia:${hoje}:${ip}`, 40, 86_400)) {
    return erro(res, 429, "Você atingiu o limite de leituras de hoje. Digite os medicamentos ou volte amanhã.");
  }
  if (await passouDoLimite(`ocr:total:${hoje}`, 300, 86_400)) {
    return erro(res, 503, "A leitura por foto atingiu o limite do dia. Digite os medicamentos manualmente.");
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return erro(res, 503, "A leitura de receitas está indisponível no momento.");

  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        model: MODELO_OCR,
        messages: [
          { role: "system", content: PROMPT_SISTEMA },
          {
            role: "user",
            content: [
              { type: "text", text: "Leia TODOS os itens da lista de prescrição, do primeiro ao último. Extraia o princípio ativo (sem sais). Não traduza para inglês." },
              { type: "image_url", image_url: { url: `data:${parsed.data.mimeType};base64,${parsed.data.imageBase64}` } },
            ],
          },
        ],
        temperature: 0,
        max_tokens: 4000,
        response_format: { type: "json_object" },
      }),
    });

    if (!r.ok) {
      console.error("[interamed/ocr] Groq respondeu", r.status);
      return erro(res, 502, "Não foi possível ler a receita agora.");
    }

    const json = await r.json();
    let medicamentos: string[] = [];
    try {
      const conteudo = JSON.parse(json?.choices?.[0]?.message?.content || "{}");
      if (Array.isArray(conteudo?.medicamentos)) {
        medicamentos = conteudo.medicamentos
          .filter((m: unknown): m is string => typeof m === "string")
          .map((m: string) => m.trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 60);
      }
    } catch {
      medicamentos = [];
    }
    // Nome comercial com um só princípio ativo vira o princípio (ex.: "Rivotril" -> "Clonazepam"),
    // para a checagem e o aprazamento reconhecerem. Associações ficam com o nome lido.
    try {
      await carregarBases();
      medicamentos = [...new Set(medicamentos.map((m) => {
        const p = principiosDe(m);
        return p.length === 1 ? p[0]!.replace(/(^|\s)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : m;
      }))];
    } catch {
      // sem a base da ANVISA: devolve os nomes como foram lidos
    }
    return res.status(200).json({ status: "sucesso", medicamentos });
  } catch (e) {
    console.error("[interamed/ocr] falha de conexão:", e instanceof Error ? e.name : "erro");
    return erro(res, 502, "Não foi possível ler a receita agora.");
  }
}
