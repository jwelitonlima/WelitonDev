import { useEffect, useRef, useState } from "react";
import type { FontesMax } from "./assets";

interface Props {
  /** Arquivos do vídeo "alfa empilhado" (metade de cima = cor, de baixo = máscara) e do poster. */
  fontes: FontesMax;
  /** Tempo atual do vídeo (segundos), a cada quadro novo, pra sincronizar saudação/legenda. */
  onTime?: (segundos: number) => void;
  className?: string;
}

const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// Metade de cima = cor; metade de baixo = alfa (canal R). O anel do chão e o arco já foram
// removidos do próprio vídeo (build-hero.py), então aqui só se separa cor/transparência.
// O smoothstep zera o "preto elevado" do decoder (16/255) pra nunca sobrar uma caixa translúcida.
const FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uMeio; // meio texel na vertical: impede o filtro LINEAR de misturar cor com máscara na emenda
void main() {
  float y = clamp(vUv.y * 0.5, uMeio, 0.5 - uMeio);
  vec3 cor = texture2D(uTex, vec2(vUv.x, y)).rgb;
  float a = texture2D(uTex, vec2(vUv.x, y + 0.5)).r;
  a = smoothstep(0.07, 0.97, a);
  gl_FragColor = vec4(cor * a, a); // premultiplicado
}`;

const mobile = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

/**
 * Holograma do M.A.X. em vídeo real, sem fundo (alfa via WebGL; funciona em Safari iOS e Chrome Android,
 * que não têm WebM com alfa em comum). Vivo desde o 1º quadro: o poster é o 1º quadro real do vídeo
 * (mesmos pixels), o vídeo toca sozinho (mudo, playsinline, em loop) e o canvas assume sem "pulo".
 */
export function MaxHologramVideo({ fontes, onTime, className = "" }: Props) {
  const [ehMobile] = useState(mobile);
  const src = ehMobile ? fontes.video.m : fontes.video.d;
  const [pronto, setPronto] = useState(false);
  const [semWebGL, setSemWebGL] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) {
      setSemWebGL(true);
      return;
    }

    const compilar = (tipo: number, codigo: string) => {
      const sh = gl.createShader(tipo)!;
      gl.shaderSource(sh, codigo);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "erro no shader");
      return sh;
    };
    let programa: WebGLProgram;
    try {
      programa = gl.createProgram()!;
      gl.attachShader(programa, compilar(gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(programa, compilar(gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(programa);
      if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programa) ?? "erro ao ligar");
    } catch (erro) {
      console.error("[M.A.X.] WebGL indisponível (vídeo):", erro);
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
    gl.uniform1i(gl.getUniformLocation(programa, "uTex"), 0);
    const uMeio = gl.getUniformLocation(programa, "uMeio");
    gl.uniform1f(uMeio, 0.25 / 360);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const textura = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const redimensionar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      // não precisa mais pixels do que o vídeo tem (metade de cima = cor)
      const larguraMax = video.videoWidth || (ehMobile ? 480 : 720);
      const k = Math.min(1, larguraMax / Math.max(1, r.width * dpr));
      canvas.width = Math.max(1, Math.round(r.width * dpr * k));
      canvas.height = Math.max(1, Math.round(r.height * dpr * k));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    redimensionar();
    const observador = new ResizeObserver(() => {
      redimensionar();
      if (video.readyState >= 2) desenhar();
    });
    observador.observe(canvas);

    const conexao = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // O vídeo (curto, mudo, em loop) toca MESMO com prefers-reduced-motion: só o parallax/pulso/idle do Hero
    // (MaxHologramaHero) ficam desligados nesse modo. Aqui só a economia de dados (saveData) segura o vídeo.
    const reduzido = !!conexao?.saveData;

    function desenhar() {
      if (video!.videoHeight) gl!.uniform1f(uMeio, 0.5 / video!.videoHeight);
      gl!.bindTexture(gl!.TEXTURE_2D, textura);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, video!);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      setPronto(true);
    }

    // Laço rAF: redesenha só quando video.currentTime mudou. (requestVideoFrameCallback não é confiável com o
    // <video> em opacity 0; o rAF independe disso.)
    let id = 0;
    let parado = false;
    let ultimo = -1;
    const laco = () => {
      if (parado) return;
      if (video.readyState >= 2 && video.currentTime !== ultimo) {
        ultimo = video.currentTime;
        desenhar();
        onTimeRef.current?.(ultimo);
      }
      id = requestAnimationFrame(laco);
    };
    id = requestAnimationFrame(laco);

    const aoCarregar = () => desenhar(); // 1º quadro (mesmo parado, em reduced-motion)
    video.addEventListener("loadeddata", aoCarregar);

    let visivel = true;
    const tocar = () => {
      if (reduzido || !visivel || document.hidden) return;
      video.play().catch(() => esperarGesto());
    };
    // autoplay barrado (economia de bateria do iOS etc.): toca no primeiro toque/rolagem
    let esperando = false;
    const gestos = ["pointerdown", "touchstart", "keydown", "scroll"] as const;
    const aoGesto = () => {
      gestos.forEach((g) => window.removeEventListener(g, aoGesto));
      esperando = false;
      tocar();
    };
    function esperarGesto() {
      if (esperando) return;
      esperando = true;
      gestos.forEach((g) => window.addEventListener(g, aoGesto, { passive: true }));
    }

    const io = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      if (!visivel) video.pause();
      else tocar();
    });
    io.observe(canvas);
    const aoMudarAba = () => (document.hidden ? video.pause() : tocar());
    document.addEventListener("visibilitychange", aoMudarAba);

    video.muted = true;
    if (reduzido) video.load();
    else tocar();

    return () => {
      parado = true;
      cancelAnimationFrame(id);
      video.removeEventListener("loadeddata", aoCarregar);
      gestos.forEach((g) => window.removeEventListener(g, aoGesto));
      io.disconnect();
      document.removeEventListener("visibilitychange", aoMudarAba);
      observador.disconnect();
      gl.deleteTexture(textura);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(programa);
    };
  }, [src, ehMobile]);

  return (
    <div className={className || "relative"}>
      {/* o vídeo só serve de textura: transparente, mas dentro da tela (iOS não decodifica vídeo fora dela) */}
      <video ref={videoRef} src={src} muted loop playsInline autoPlay preload="auto" tabIndex={-1} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, pointerEvents: "none" }} />
      {/* poster = 1º quadro REAL do vídeo (WebP com transparência): aparece no 1º paint; some quando o canvas desenha */}
      <picture>
        <source media="(max-width: 767px)" srcSet={fontes.poster.m} />
        <img
          src={fontes.poster.d}
          alt={semWebGL ? "M.A.X." : ""}
          aria-hidden={semWebGL ? undefined : true}
          fetchPriority="high"
          decoding="async"
          className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${pronto && !semWebGL ? "opacity-0" : "opacity-100"}`}
        />
      </picture>
      {!semWebGL && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" role="img" aria-label="M.A.X., assistente virtual em holograma" />}
    </div>
  );
}
