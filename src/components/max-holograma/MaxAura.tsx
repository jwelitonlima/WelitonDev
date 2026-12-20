import { useEffect, useRef } from "react";
import type { MaxState } from "./tipos";

interface MaxAuraProps {
  state: MaxState;
  /** Amplitude 0..1 vinda do VoiceEngine (só importa quando state === "speaking"). */
  amplitude: number;
  /** 0..1. Multiplica o tamanho/opacidade geral da aura. Vem do slider de teste. */
  intensity: number;
}

/**
 * Halo/névoa de luz orgânica atrás do personagem. Desenhada em <canvas> (não
 * em anéis de SVG/CSS na frente do corpo) pra conseguir um brilho difuso e
 * partículas sem poluir visualmente.
 *
 * Camadas, nessa ordem:
 *   1. 3 "blobs" de luz (branco, ciano clarinho, lilás/prata) com blur forte,
 *      cada um com fase própria de respiração — evita que pulsem
 *      sincronizados (o que pareceria mecânico).
 *   2. Partículas microscópicas (poucas, baixíssima opacidade) orbitando
 *      devagar ao redor da silhueta.
 *
 * Reatividade:
 *   - idle / listening / thinking: "respiração" orgânica (soma de duas
 *     senoides com frequências diferentes, pra não parecer um loop óbvio).
 *   - speaking: a respiração continua de fundo, mas a amplitude do áudio some
 *     um boost extra de escala/opacidade em tempo real.
 *   - success: um pulso único, mais brilhante, que decai.
 */
export function MaxAura({ state, amplitude, intensity }: MaxAuraProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  // guarda os valores mais recentes em refs pra não precisar recriar o loop
  // de animação toda vez que state/amplitude/intensity mudam.
  const stateRef = useRef(state);
  const amplitudeRef = useRef(amplitude);
  const intensityRef = useRef(intensity);
  stateRef.current = state;
  amplitudeRef.current = amplitude;
  intensityRef.current = intensity;

  // posições/fases fixas das partículas, geradas uma vez só.
  const particlesRef = useRef(
    Array.from({ length: 22 }, (_, i) => ({
      angulo: (i / 22) * Math.PI * 2 + Math.random() * 0.4,
      raio: 0.62 + Math.random() * 0.3, // fração do raio do canvas
      // velocidade angular aumentada (antes era quase imperceptível, levava
      // minutos pra dar uma volta) — agora dá pra ver as partículas
      // orbitando em poucos segundos.
      velocidadeAngular: (Math.random() - 0.5) * 0.6,
      faseCintilar: Math.random() * Math.PI * 2,
      velocidadeCintilar: 0.6 + Math.random() * 0.8,
      tamanho: 0.8 + Math.random() * 1.4,
    }))
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let largura = 0;
    let altura = 0;
    const dpr = 1; // névoa difusa não precisa de retina: metade do custo

    const redimensionar = () => {
      const rect = canvas.getBoundingClientRect();
      largura = rect.width;
      altura = rect.height;
      canvas.width = largura * dpr;
      canvas.height = altura * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    redimensionar();
    window.addEventListener("resize", redimensionar);

    let successPulso = 0; // 0..1, decai depois de entrar em "success"
    let ultimoState: MaxState = stateRef.current;

    const desenhar = (tMs: number) => {
      const t = tMs / 1000;
      const s = stateRef.current;
      const amp = amplitudeRef.current;
      const intensidade = intensityRef.current;

      if (s === "success" && ultimoState !== "success") successPulso = 1;
      ultimoState = s;
      successPulso *= 0.96;

      ctx.clearRect(0, 0, largura, altura);

      const cx = largura / 2;
      const cy = altura * 0.46; // o personagem ocupa mais a parte de cima do card
      const raioBase = Math.min(largura, altura) * 0.38;

      // "Respiração" orgânica: soma de duas senoides com frequências
      // diferentes, pra não parecer um pulso mecânico de metrônomo.
      // Ciclo curto (poucos segundos) e faixa bem maior de variação, pra ficar
      // visivelmente viva mesmo parado (ajustado depois de perceber que a
      // versão original tinha ciclo de ~10s e quase não dava pra notar).
      const respirar =
        0.5 + 0.35 * Math.sin(t * 1.7) + 0.15 * Math.sin(t * 2.9 + 1.1);

      let boost = 0; // 0..~1, extra de escala/opacidade por cima da respiração
      if (s === "speaking") boost = amp * 0.9;
      else if (s === "listening") boost = 0.22 * (0.5 + 0.5 * Math.sin(t * 2.6));
      else if (s === "thinking") boost = 0.18 * (0.5 + 0.5 * Math.sin(t * 3.4));
      boost += successPulso * 0.8;

      const escalaGeral = (0.72 + respirar * 0.55 + boost * 0.6) * intensidade;
      const opacidadeGeral = Math.min(1, (0.3 + respirar * 0.5 + boost * 0.6) * intensidade);

      // ---- blobs de luz (ciano / azul / lilás) ----
      // Cores mais saturadas que antes: o personagem agora é um holograma sem
      // o brilho branco que vinha embutido na foto, e branco sobre o fundo
      // claro da página simplesmente não aparece.
      const blobs: Array<{ cor: string; dx: number; dy: number; fase: number; escala: number }> = [
        { cor: "110,210,255", dx: 0, dy: -0.08, fase: 0, escala: 1 },
        { cor: "120,160,255", dx: -0.24, dy: 0.1, fase: 2.1, escala: 0.9 },
        { cor: "190,160,255", dx: 0.24, dy: 0.12, fase: 4.2, escala: 0.88 },
      ];

      ctx.globalCompositeOperation = "lighter";
      for (const blob of blobs) {
        const fase = 0.5 + 0.5 * Math.sin(t * 0.5 + blob.fase);
        const bx = cx + blob.dx * raioBase * (1 + fase * 0.3);
        const by = cy + blob.dy * raioBase;
        // o brilho termina (alfa 0) antes da borda do canvas: sem corte duro / "caixa" retangular
        const raio = Math.min(raioBase * blob.escala * escalaGeral * (0.9 + fase * 0.25), bx, largura - bx, by, altura - by);
        if (raio <= 1) continue;
        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, raio);
        grad.addColorStop(0, `rgba(${blob.cor}, ${opacidadeGeral * 0.5})`);
        grad.addColorStop(0.5, `rgba(${blob.cor}, ${opacidadeGeral * 0.18})`);
        grad.addColorStop(1, `rgba(${blob.cor}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, raio, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // ---- partículas microscópicas ----
      for (const p of particlesRef.current) {
        p.angulo += p.velocidadeAngular * 0.016;
        const cintilar = 0.5 + 0.5 * Math.sin(t * p.velocidadeCintilar + p.faseCintilar);
        const raioParticula = raioBase * p.raio * escalaGeral;
        const px = cx + Math.cos(p.angulo) * raioParticula;
        const py = cy + Math.sin(p.angulo) * raioParticula * 0.9;
        const opacidadeParticula = cintilar * 0.35 * intensidade;
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${opacidadeParticula})`;
        ctx.arc(px, py, p.tamanho, 0, Math.PI * 2);
        ctx.fill();
      }

      rafRef.current = requestAnimationFrame(desenhar);
    };

    // pausa fora da tela / aba escondida
    let visivel = true;
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; });
    io.observe(canvas);
    const desenharSeVisivel = (tMs: number) => {
      if (!visivel || document.hidden) { rafRef.current = requestAnimationFrame(desenharSeVisivel); return; }
      desenhar(tMs);
    };
    rafRef.current = requestAnimationFrame(desenharSeVisivel);
    return () => {
      window.removeEventListener("resize", redimensionar);
      io.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
