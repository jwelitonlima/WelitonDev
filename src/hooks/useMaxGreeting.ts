import { useEffect, useRef, useState } from "react";

export interface MaxBeat {
  /** Índice da imagem do memoji pra essa fala, dentro do array `heroPortraits`. */
  imageIndex: number;
  /** Texto exibido no balão. */
  text: string;
  /** Quanto tempo (ms) esse "beat" fica na tela antes do próximo. */
  durationMs: number;
}

/**
 * Roteiro da saudação do M.A.X. A piada é dele: o nome "legal" (tipo Sexta-feira,
 * do Homem de Ferro) já tinha dono, então sobrou a sigla.
 */
const BEATS: MaxBeat[] = [
  { imageIndex: 0, text: "Olá, eu sou o M.A.X., sigla do nome.", durationMs: 2800 },
  {
    imageIndex: 3,
    text: "É, eu sei... eu queria um nome legal, tipo Sexta-feira, do Homem de Ferro. Mas já foi patenteado, daí só me sobrou isso.",
    durationMs: 5600,
  },
  { imageIndex: 1, text: "Mas eu sou bem melhor que ele...", durationMs: 2600 },
];

const CHAVE_SESSAO = "max-greeting-played";

/**
 * Toca a saudação do M.A.X. uma vez por sessão: troca de foto do memoji
 * (neutra → pensativa → confiante) com legenda animada, sem áudio.
 */
export function useMaxGreeting() {
  const [beatIndex, setBeatIndex] = useState<number | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const jaTocou = sessionStorage.getItem(CHAVE_SESSAO);
    if (jaTocou) return;
    sessionStorage.setItem(CHAVE_SESSAO, "1");

    let acumulado = 0;
    BEATS.forEach((_, i) => {
      const t = window.setTimeout(() => setBeatIndex(i), acumulado);
      timers.current.push(t);
      acumulado += BEATS[i].durationMs;
    });
    const tFim = window.setTimeout(() => setBeatIndex(null), acumulado);
    timers.current.push(tFim);

    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, []);

  const beat = beatIndex !== null ? BEATS[beatIndex] : null;

  return {
    /** Índice de imagem a mostrar enquanto a saudação está ativa (null fora dela). */
    imageIndex: beat?.imageIndex ?? null,
    /** Texto do balão (null fora da saudação). */
    caption: beat?.text ?? null,
    /** true enquanto a sequência está rodando. */
    ativo: beat !== null,
  };
}
