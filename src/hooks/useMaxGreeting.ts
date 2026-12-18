import { useEffect, useRef, useState } from "react";

export interface MaxBeat {
  /** Índice da imagem do memoji pra essa fala, dentro do array `heroPortraits`. */
  imageIndex: number;
  /** Texto exibido no balão e também falado em voz (Web Speech API). */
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

function falar(texto: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const utter = new SpeechSynthesisUtterance(texto);
    utter.lang = "pt-BR";
    const vozes = window.speechSynthesis.getVoices();
    const vozPt = vozes.find((v) => v.lang?.toLowerCase().startsWith("pt"));
    if (vozPt) utter.voice = vozPt;
    utter.rate = 1;
    window.speechSynthesis.speak(utter);
  } catch {
    // Navegador sem suporte, ou autoplay de áudio bloqueado: segue só com a legenda.
  }
}

/**
 * Toca a saudação do M.A.X. uma vez por sessão (texto + troca de foto do memoji),
 * com narração por voz quando o navegador permite. Vários navegadores só liberam
 * áudio depois de um gesto da pessoa, por isso o autoplay roda sem voz e existe
 * `repetirComVoz` pra tocar com áudio a partir de um clique.
 */
export function useMaxGreeting() {
  const [beatIndex, setBeatIndex] = useState<number | null>(null);
  const timers = useRef<number[]>([]);

  const limparTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const tocar = (comVoz: boolean) => {
    limparTimers();
    window.speechSynthesis?.cancel();
    let acumulado = 0;
    BEATS.forEach((beat, i) => {
      const t = window.setTimeout(() => {
        setBeatIndex(i);
        if (comVoz) falar(beat.text);
      }, acumulado);
      timers.current.push(t);
      acumulado += beat.durationMs;
    });
    const tFim = window.setTimeout(() => setBeatIndex(null), acumulado);
    timers.current.push(tFim);
  };

  useEffect(() => {
    const jaTocou = sessionStorage.getItem(CHAVE_SESSAO);
    if (!jaTocou) {
      sessionStorage.setItem(CHAVE_SESSAO, "1");
      tocar(false);
    }
    return () => {
      limparTimers();
      window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const beat = beatIndex !== null ? BEATS[beatIndex] : null;

  return {
    /** Índice de imagem a mostrar enquanto a saudação está ativa (null fora dela). */
    imageIndex: beat?.imageIndex ?? null,
    /** Texto do balão (null fora da saudação). */
    caption: beat?.text ?? null,
    /** true enquanto a sequência está rodando. */
    ativo: beat !== null,
    /** Toca de novo, desta vez com voz (chamar a partir de um clique). */
    repetirComVoz: () => tocar(true),
  };
}
