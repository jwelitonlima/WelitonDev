import { useEffect, useRef, useState } from "react";

interface Props {
  /** .mp4 "alfa empilhado": metade de cima é a cor, metade de baixo é a máscara de transparência. */
  src: string;
  /** Versão leve (menor resolução) usada em celular/tela estreita. Se ausente, usa `src`. */
  srcMobile?: string;
  /** PNG com transparência de verdade (1º frame), pra navegador sem WebGL e pra "prefers-reduced-motion". */
  poster: string;
  /** Avisa o tempo atual do vídeo (segundos), pra sincronizar legenda/saudação com a fala. */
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

// Metade de cima do vídeo = cor; metade de baixo = alfa (só o canal R importa).
const FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
void main() {
  vec3 cor = texture2D(uTex, vec2(vUv.x, vUv.y * 0.5)).rgb;
  float a = texture2D(uTex, vec2(vUv.x, vUv.y * 0.5 + 0.5)).r;
  // some o pé do vídeo (anel/faixa de luz no chão e corte do tronco) com um degradê suave
  a *= 1.0 - smoothstep(0.74, 0.86, vUv.y);
  gl_FragColor = vec4(cor * a, a); // premultiplicado
}`;

/**
 * Holograma do M.A.X. em VÍDEO real (gerado por IA), com fundo removido.
 * O vídeo fonte vem no formato "alfa empilhado" (recorta.py); este
 * componente lê o vídeo como textura WebGL e separa cor/máscara em tempo
 * real, pra ele flutuar sem fundo igual ao holograma por foto.
 */
export function MaxHologramVideo({ src, srcMobile, poster, onTime, className = "" }: Props) {
  // escolhe a fonte uma vez: celular/tela estreita ganha o arquivo leve
  const [fonte] = useState(() => {
    if (typeof window === "undefined") return src;
    return srcMobile && window.matchMedia("(max-width: 767px)").matches ? srcMobile : src;
  });
  const [pronto, setPronto] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [semWebGL, setSemWebGL] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) {
      setSemWebGL(true);
      return;
    }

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
    const uTex = gl.getUniformLocation(programa, "uTex");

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
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    redimensionar();
    const observador = new ResizeObserver(redimensionar);
    observador.observe(canvas);

    const conexao = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // reduzir movimento ou economia de dados: fica só no poster, sem baixar/animar o vídeo
    const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!conexao?.saveData;
    let raf = 0;
    let desenhouUltimo = false;

    let visivel = true;
    const io = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      if (!visivel) video.pause();
      else if (!movimentoReduzido && !document.hidden) video.play().catch(() => {});
    });
    io.observe(canvas);
    const aoMudarAba = () => {
      if (document.hidden) video.pause();
      else if (visivel && !movimentoReduzido) video.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", aoMudarAba);

    const desenhar = () => {
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1i(uTex, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      setPronto(true);
    };

    const quadro = () => {
      raf = requestAnimationFrame(quadro);
      if (video.readyState < 2 || !visivel) return; // HAVE_CURRENT_DATA
      if (movimentoReduzido) {
        // Sem animação: desenha só o 1º frame carregado e para.
        if (!desenhouUltimo) { desenhar(); desenhouUltimo = true; }
        return;
      }
      desenhar();
      onTime?.(video.currentTime);
    };
    raf = requestAnimationFrame(quadro);

    video.muted = true;
    if (movimentoReduzido) video.load();
    else video.play().catch(() => {}); // autoplay pode falhar em alguns navegadores; fica no poster

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", aoMudarAba);
      observador.disconnect();
      gl.deleteTexture(textura);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(programa);
    };
  }, [fonte, onTime]);

  return (
    <div className={className || "relative"}>
      {/* vídeo real fica fora da tela: só serve de textura pro canvas */}
      <video ref={videoRef} src={fonte} muted loop playsInline autoPlay preload="auto" style={{ position: "absolute", width: 1, height: 1, left: -9999, top: -9999 }} aria-hidden="true" />
      {/* poster transparente aparece já no 1º paint e some quando o 1º quadro do vídeo está desenhado */}
      {!semWebGL && (
        <img src={poster} alt="" aria-hidden="true" decoding="async" className={`absolute inset-0 w-full h-full object-fill pointer-events-none transition-opacity duration-300 ${pronto ? "opacity-0" : "opacity-100"}`} />
      )}
      {semWebGL ? (
        <img src={poster} alt="M.A.X." className="absolute inset-0 w-full h-full object-contain" />
      ) : (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" role="img" aria-label="M.A.X." />
      )}
    </div>
  );
}
