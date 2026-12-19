import { useEffect, useRef, useState } from "react";
import { VERTEX_SHADER, criarFragmentShader } from "./hologramShader";
import avatarPadrao from "./max-avatar.jpg";

/** Mão que se mexe: elipse (UV) + modo. Com `giro`, gira em volta do `pulso`; sem, os dedos batucam. */
export interface MaoViva {
  elipse: [number, number, number, number];
  dedoPx?: number;
  pulso?: [number, number];
  giro?: number;
  freq?: number;
}

interface MaxHologramProps {
  /** Imagens a exibir como holograma. Se várias, ciclam pelo `indice`. */
  imagens?: string[];
  /** Qual imagem mostrar agora (ex.: sincronizado com a saudação). */
  indice?: number;
  /** Elipse do cabelo de cada imagem (cx, cy, rx, ry em UV) pra ele flutuar. */
  cabelos?: [number, number, number, number][];
  /** Tamanho das imagens em px (pro balanço do cabelo ter tamanho fixo). */
  tamanho?: [number, number];
  /** As imagens já vêm recortadas (PNG com transparência)? */
  usaAlfa?: boolean;
  /** Mão de cada imagem que ganha vida (null = parada). */
  maos?: (MaoViva | null)[];
  /** Se está teclando agora (anima os dedos). */
  digitando?: boolean;
}

/** Aproxima `atual` de `alvo` com velocidades diferentes pra subir/descer. */
const suavizar = (atual: number, alvo: number, subir: number, descer: number) =>
  atual + (alvo - atual) * (alvo > atual ? subir : descer);

/** Mola amortecida: segue o alvo com leve "assentamento" (movimento vivo). */
class Mola {
  valor = 0;
  vel = 0;
  constructor(private rigidez: number, private amortecimento: number) {}
  passo(alvo: number, dt: number) {
    const forca = (alvo - this.valor) * this.rigidez - this.vel * this.amortecimento;
    this.vel += forca * dt;
    this.valor += this.vel * dt;
    return this.valor;
  }
}

/**
 * Personagem do M.A.X. em holograma (WebGL), versão SÓ VISUAL pro portfólio.
 * Recebe uma ou VÁRIAS imagens (memojis de fundo cinza limpo) e aplica o
 * tratamento de holograma: recorta o fundo, deixa flutuando, com scanlines,
 * brilho de contorno, respiração e leve glitch. Quando `indice` muda, troca a
 * forma com um glitch curto (como se o holograma "re-projetasse").
 *
 * Não deforma o rosto (boca/olhos), porque cada memoji está numa pose
 * diferente; só o visual de holograma, que é agnóstico à pose.
 */
export function MaxHologram({ imagens, indice = 0, cabelos, tamanho = [864, 1184], usaAlfa = false, maos, digitando = false }: MaxHologramProps) {
  const cabeloRef = useRef({ cabelos, tamanho, indice, usaAlfa, maos, digitando });
  cabeloRef.current = { cabelos, tamanho, indice, usaAlfa, maos, digitando };
  const lista = imagens && imagens.length ? imagens : [avatarPadrao];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const texturaRef = useRef<WebGLTexture | null>(null);
  const trocaGlitchRef = useRef(0);
  const [semWebGL, setSemWebGL] = useState(false);

  /** Carrega uma imagem na textura já existente (sem recriar o WebGL). */
  function carregarImagem(src: string) {
    const gl = glRef.current;
    const textura = texturaRef.current;
    if (!gl || !textura) return;
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    };
    img.src = src;
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) {
      setSemWebGL(true);
      return;
    }
    glRef.current = gl;

    const compilar = (tipo: number, fonte: string) => {
      const sh = gl.createShader(tipo)!;
      gl.shaderSource(sh, fonte);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "erro no shader");
      return sh;
    };
    let programa: WebGLProgram;
    try {
      programa = gl.createProgram()!;
      gl.attachShader(programa, compilar(gl.VERTEX_SHADER, VERTEX_SHADER));
      gl.attachShader(programa, compilar(gl.FRAGMENT_SHADER, criarFragmentShader()));
      gl.linkProgram(programa);
      if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programa) ?? "erro ao ligar");
    } catch (erro) {
      console.error("[M.A.X.] WebGL indisponível:", erro);
      setSemWebGL(true);
      return;
    }
    gl.useProgram(programa);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(programa, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (nome: string) => gl.getUniformLocation(programa, nome);
    const U = {
      tex: u("uTex"), time: u("uTime"), resY: u("uResY"), open: u("uOpen"), close: u("uClose"),
      wide: u("uWide"), brow: u("uBrow"), breath: u("uBreath"), blink: u("uBlink"), level: u("uLevel"),
      amp: u("uAmp"), glitch: u("uGlitch"), success: u("uSuccess"), headRot: u("uHeadRot"),
      headY: u("uHeadY"), motion: u("uMotion"), hair: u("uHair"), px: u("uPx"), usaAlfa: u("uUsaAlfa"), dedos: u("uDedos"), digita: u("uDigita"), maoB: u("uMaoB"),
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    // textura: cria uma vez, carrega a imagem atual
    const textura = gl.createTexture();
    texturaRef.current = textura;
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // pixel temporário até a imagem carregar (transparente)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    let fotoPronta = false;
    const imgInicial = new Image();
    imgInicial.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgInicial);
      fotoPronta = true;
    };
    imgInicial.src = lista[Math.min(indice, lista.length - 1)];

    const redimensionar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    redimensionar();
    const observador = new ResizeObserver(redimensionar);
    observador.observe(canvas);

    const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const molaRot = new Mola(40, 10);
    const molaY = new Mola(70, 13);
    let nivel = 0.2;
    let glitch = 0;
    let digitaSuave = 0;
    let anterior = performance.now();
    let raf = 0;
    const t0 = performance.now();

    const quadro = (agora: number) => {
      raf = requestAnimationFrame(quadro);
      if (!fotoPronta) return;
      const dt = Math.min(0.05, Math.max(0.001, (agora - anterior) / 1000));
      anterior = agora;
      const t = (agora - t0) / 1000;

      nivel = suavizar(nivel, 0.22 + 0.06 * Math.sin(t * 1.3), 0.08, 0.05);

      // glitch: falhas raras + explosão quando troca de forma
      if (trocaGlitchRef.current > 0) {
        glitch = Math.max(glitch, 0.9);
        trocaGlitchRef.current = 0;
      }
      if (Math.random() < 0.002) glitch = Math.max(glitch, 0.4 + Math.random() * 0.3);
      glitch *= 0.86;

      const alvoRot = 0.016 * Math.sin(t * 0.55) + 0.009 * Math.sin(t * 1.37);
      const rot = molaRot.passo(alvoRot, dt);
      const alvoY = 0.006 * Math.sin(t * 0.8) + 0.003 * Math.sin(t * 1.9);
      const headY = molaY.passo(alvoY, dt);
      const breath = 1.0 + 0.01 * Math.sin(t * 1.5);

      const m = movimentoReduzido ? 0 : 1;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1i(U.tex, 0);
      gl.uniform1f(U.time, t);
      gl.uniform1f(U.resY, canvas.height);
      gl.uniform1f(U.open, 0);
      gl.uniform1f(U.close, 0);
      gl.uniform1f(U.wide, 0);
      gl.uniform1f(U.brow, 0);
      gl.uniform1f(U.blink, 0);
      gl.uniform1f(U.level, nivel);
      gl.uniform1f(U.amp, 0);
      gl.uniform1f(U.glitch, glitch * m);
      gl.uniform1f(U.success, 0);
      gl.uniform1f(U.headRot, rot * (m ? 1 : 0.3));
      gl.uniform1f(U.headY, headY);
      gl.uniform1f(U.breath, m ? breath : 1.0);
      gl.uniform1f(U.motion, m);
      const cb = cabeloRef.current;
      const h = cb.cabelos?.[Math.min(cb.indice, cb.cabelos.length - 1)];
      gl.uniform4f(U.hair, h ? h[0] : 0, h ? h[1] : 0, h ? h[2] : 0, h ? h[3] : 0);
      gl.uniform2f(U.px, 1 / cb.tamanho[0], 1 / cb.tamanho[1]);
      gl.uniform1f(U.usaAlfa, cb.usaAlfa ? 1 : 0);
      const mao = cb.maos?.[Math.min(cb.indice, cb.maos.length - 1)];
      const e = mao?.elipse ?? [0, 0, 0, 0];
      gl.uniform4f(U.dedos, e[0], e[1], e[2], e[3]);
      if (mao?.giro) gl.uniform4f(U.maoB, mao.pulso![0], mao.pulso![1], mao.giro, mao.freq ?? 6);
      else gl.uniform4f(U.maoB, 0, 0, 0, mao?.dedoPx ?? 17);
      digitaSuave += ((cb.digitando ? 1 : 0) - digitaSuave) * 0.12;
      gl.uniform1f(U.digita, digitaSuave);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(quadro);

    return () => {
      cancelAnimationFrame(raf);
      observador.disconnect();
      gl.deleteTexture(textura);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(programa);
      glRef.current = null;
      texturaRef.current = null;
    };
  }, []);

  // troca a imagem quando o índice muda, com um glitch pra mascarar o corte
  useEffect(() => {
    if (!texturaRef.current) return;
    trocaGlitchRef.current = 1;
    carregarImagem(lista[Math.min(indice, lista.length - 1)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indice]);

  if (semWebGL) {
    return (
      <div className="absolute inset-0">
        <img src={lista[Math.min(indice, lista.length - 1)]} alt="M.A.X." className="w-full h-full object-contain grayscale contrast-125 opacity-80" />
      </div>
    );
  }

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" role="img" aria-label="M.A.X." />;
}
