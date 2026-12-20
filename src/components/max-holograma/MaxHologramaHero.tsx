import { useEffect, useRef } from "react";
import { MaxAura } from "./MaxAura";
import { MaxHologram } from "./MaxHologram";
import { MaxHologramVideo } from "./MaxHologramVideo";
import type { FontesMax } from "./assets";

interface Props {
  /** Classes de tamanho/posição do contêiner (ex.: "aspect-[5/4] max-w-md"). */
  className?: string;
  /** Imagens (memojis de fundo limpo) que viram holograma. Ignorado se `fontes` for passado. */
  imagens?: string[];
  /** Qual mostrar agora (modo imagens). */
  indice?: number;
  /** Vídeo + poster do M.A.X. (ver assets.ts). Se passado, usa vídeo em vez das fotos. */
  fontes?: FontesMax;
  /** Tempo atual do vídeo (segundos), pra sincronizar texto/legenda. Só com `fontes`. */
  onVideoTime?: (segundos: number) => void;
  /** Muda a cada saudação: o M.A.X. "reage" com um pulso rápido. */
  pulso?: number;
}

/**
 * Holograma do M.A.X. pronto pro Hero: aura leve atrás + personagem flutuando, sem moldura e sem fundo.
 * Vivo: respira (idle), segue de leve o ponteiro, a rolagem e o giroscópio (parallax), e dá um pulso a
 * cada saudação. Tudo desligado com prefers-reduced-motion.
 */
export function MaxHologramaHero({ className = "", imagens, indice = 0, fontes, onVideoTime, pulso = 0 }: Props) {
  const raiz = useRef<HTMLDivElement | null>(null);
  const palco = useRef<HTMLDivElement | null>(null);
  const reacao = useRef<HTMLDivElement | null>(null);

  // parallax: alvo (-1..1) vindo de ponteiro/rolagem/giroscópio, suavizado por rAF só enquanto se move
  useEffect(() => {
    const el = palco.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alvoX = 0, alvoY = 0, x = 0, y = 0, scroll = 0, raf = 0;
    const aplicar = () => {
      x += (alvoX - x) * 0.08;
      y += (alvoY - y) * 0.08;
      const sy = Math.min(scroll, 600) * -0.05; // sobe um pouco mais devagar que a página
      el.style.transform = `translate3d(${(x * 10).toFixed(2)}px, ${(y * 6 + sy).toFixed(2)}px, 0) rotateY(${(x * 3).toFixed(2)}deg) rotateX(${(-y * 2).toFixed(2)}deg)`;
      raf = Math.abs(alvoX - x) + Math.abs(alvoY - y) > 0.002 ? requestAnimationFrame(aplicar) : 0;
    };
    const acordar = () => { if (!raf) raf = requestAnimationFrame(aplicar); };
    const aoPonteiro = (e: PointerEvent) => {
      alvoX = (e.clientX / window.innerWidth - 0.5) * 2;
      alvoY = (e.clientY / window.innerHeight - 0.5) * 2;
      acordar();
    };
    const aoRolar = () => { scroll = window.scrollY; acordar(); };
    const aoGirar = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      alvoX = Math.max(-1, Math.min(1, e.gamma / 25));
      alvoY = Math.max(-1, Math.min(1, (e.beta - 50) / 30));
      acordar();
    };
    window.addEventListener("pointermove", aoPonteiro, { passive: true });
    window.addEventListener("scroll", aoRolar, { passive: true });
    // iOS exige permissão pro giroscópio: só liga onde não precisa (Android etc.)
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: unknown } | undefined;
    const giroscopio = !!DOE && typeof DOE.requestPermission !== "function";
    if (giroscopio) window.addEventListener("deviceorientation", aoGirar, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", aoPonteiro);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("deviceorientation", aoGirar);
    };
  }, []);

  // pulso de reação a cada troca de saudação
  useEffect(() => {
    if (!pulso || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    reacao.current?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.025) translateY(-4px)" }, { transform: "scale(1)" }],
      { duration: 650, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  }, [pulso]);

  return (
    <div ref={raiz} className={`relative ${className}`} style={{ perspective: 900 }}>
      <MaxAura state="idle" amplitude={0} intensity={0.35} />
      <div ref={palco} className="absolute inset-0 will-change-transform">
        <div className="absolute inset-0 max-idle">
          <div ref={reacao} className="absolute inset-0">
            {fontes ? <MaxHologramVideo fontes={fontes} onTime={onVideoTime} className="absolute inset-0" /> : <MaxHologram imagens={imagens} indice={indice} />}
          </div>
        </div>
      </div>
    </div>
  );
}
