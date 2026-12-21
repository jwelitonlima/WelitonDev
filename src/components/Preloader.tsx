// src/components/Preloader.tsx — abertura do site com a marca "Weliton Dev".
// O "v" de Dev gira e vira a seta do prompt de comando (>_), volta a ser "Dev"
// e a marca voa para o lugar dela no cabeçalho. Toca uma vez por visita (sessão).
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const CHAVE = "wd_preloader_visto";
const DURACAO = 5800; // ms, até a marca chegar ao cabeçalho

const limita = (x: number) => Math.min(1, Math.max(0, x));
const trecho = (t: number, a: number, b: number) => limita((t - a) / (b - a));
const suave = (x: number) => 1 - Math.pow(1 - limita(x), 3);
const vaiVolta = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function jaViu(): boolean {
  try {
    return sessionStorage.getItem(CHAVE) === "1";
  } catch {
    return true; // sem armazenamento: não segura o visitante
  }
}

export default function Preloader() {
  const [ativo, setAtivo] = useState(() => typeof window !== "undefined" && !jaViu());
  const fundo = useRef<HTMLDivElement>(null);
  const marca = useRef<HTMLDivElement>(null);
  const de = useRef<HTMLSpanElement>(null);
  const deMiolo = useRef<HTMLSpanElement>(null);
  const v = useRef<HTMLSpanElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const progresso = useRef<HTMLSpanElement>(null);

  // Trava a rolagem enquanto a abertura está na tela
  useLayoutEffect(() => {
    if (!ativo) return;
    const antes = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = antes;
    };
  }, [ativo]);

  useEffect(() => {
    if (!ativo) return;
    try {
      sessionStorage.setItem(CHAVE, "1");
    } catch {
      /* armazenamento indisponível: segue sem marcar */
    }
    const elMarca = marca.current, elDe = de.current, elDeMiolo = deMiolo.current, elV = v.current, elCursor = cursor.current;
    const elFundo = fundo.current, elBarra = barra.current, elProgresso = progresso.current;
    if (!elMarca || !elDe || !elDeMiolo || !elV || !elCursor || !elFundo || !elBarra || !elProgresso) {
      setAtivo(false);
      return;
    }

    // Quem pediu menos movimento vê só a marca e o site abre em seguida
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      elMarca.style.opacity = "1";
      elCursor.style.width = "0";
      const a = window.setTimeout(() => {
        elFundo.style.transition = elMarca.style.transition = "opacity 300ms ease";
        elFundo.style.opacity = elMarca.style.opacity = "0";
      }, 700);
      const b = window.setTimeout(() => setAtivo(false), 1050);
      return () => {
        clearTimeout(a);
        clearTimeout(b);
      };
    }

    const larguraDe = elDe.getBoundingClientRect().width;
    const larguraCursor = elCursor.getBoundingClientRect().width;
    const fonte = parseFloat(getComputedStyle(elMarca).fontSize);
    let alvo: { x: number; y: number; escala: number } | null = null;
    let quadro = 0;
    const inicio = performance.now();

    const desenha = (agora: number) => {
      const t = agora - inicio;
      // 1) entra "Weliton Dev" (0–600)   2) o "v" vira a seta e o "De" recolhe (1300–2000)
      // 3) underline do prompt piscando (2000–3500)   4) a seta volta a ser "v" (3500–4200)
      // 5) a marca voa para o cabeçalho e o site aparece (4900–5800)
      const entra = suave(trecho(t, 0, 600));
      const p = vaiVolta(trecho(t, 1300, 2000)) * (1 - vaiVolta(trecho(t, 3500, 4200))); // 0 = "Dev", 1 = prompt, controla o giro do v
      // q: tempo próprio do "De" sumir/reaparecer, mais rápido e separado do tempo do v girar.
      // Antes os dois usavam o mesmo "p": num print parado no meio, dava pra pegar o "De" ainda
      // meio visível (opacidade parcial, largura parcial) ao lado do "v" já meio girado, parecendo
      // cortado/dobrado. Com "q" o "De" já sumiu de vez (opacidade e largura zero) bem antes do
      // giro do v ficar perceptível, e só reaparece quando o v já voltou quase todo a ser "v".
      const q = vaiVolta(trecho(t, 1300, 1550)) * (1 - vaiVolta(trecho(t, 3950, 4200)));
      const fecha = suave(trecho(t, 4900, 5800));

      elDe.style.width = `${larguraDe * (1 - q)}px`;
      elDe.style.opacity = String(1 - Math.min(1, q * 2.6));
      // encolhe o "De" por inteiro (scaleX), não só a caixa: a largura sozinha com overflow
      // oculto fatiava a letra "e" ao meio enquanto ainda estava visível (o "corte" relatado)
      elDeMiolo.style.transform = `scaleX(${Math.max(0.0001, 1 - q)})`;
      elV.style.transform = `rotate(${-90 * p}deg)`;
      elV.style.margin = `0 ${0.12 * p}em 0 ${0.2 * p}em`;
      const noPrompt = t > 2000 && t < 3500;
      const pisca = Math.floor((t - 2000) / 380) % 2 === 0;
      elCursor.style.width = `${larguraCursor * suave(trecho(t, 1900, 2050)) * (1 - suave(trecho(t, 3450, 3600)))}px`;
      elCursor.style.opacity = noPrompt && pisca ? "1" : "0";

      // Mede a marca do cabeçalho só na hora do voo (o site já está montado por trás)
      if (fecha > 0 && !alvo) {
        const el = document.querySelector<HTMLElement>("[data-marca-site]");
        const r = el?.getBoundingClientRect();
        if (el && r && r.width > 0) {
          alvo = { x: r.left, y: r.top + r.height / 2, escala: parseFloat(getComputedStyle(el).fontSize) / fonte };
        }
      }
      elMarca.style.transform = "none";
      const r = elMarca.getBoundingClientRect();
      const cx = (window.innerWidth - r.width) / 2;
      const cy = window.innerHeight * 0.44 - r.height / 2 + (1 - entra) * 14;
      let x = cx, y = cy, escala = 1;
      if (alvo) {
        escala = 1 + (alvo.escala - 1) * fecha;
        x = cx + (alvo.x - cx) * fecha;
        y = cy + (alvo.y - (r.height * alvo.escala) / 2 - cy) * fecha;
      }
      elMarca.style.transform = `translate(${x}px, ${y}px) scale(${escala})`;
      elMarca.style.opacity = String(entra * (1 - trecho(t, alvo ? 5620 : 4900, alvo ? 5800 : 5400)));
      elFundo.style.opacity = String(1 - suave(trecho(t, 5000, 5800)));
      elBarra.style.opacity = String(entra * (1 - suave(trecho(t, 4600, 4900))));
      elProgresso.style.transform = `scaleX(${suave(trecho(t, 150, 4600))})`;

      if (t >= DURACAO) setAtivo(false);
      else quadro = requestAnimationFrame(desenha);
    };
    quadro = requestAnimationFrame(desenha);
    return () => cancelAnimationFrame(quadro);
  }, [ativo]);

  if (!ativo) return null;

  const encolhe = { display: "inline-block", overflow: "hidden", verticalAlign: "bottom", whiteSpace: "nowrap" } as const;
  return (
    <div aria-hidden="true" className="fixed inset-0 z-[9999] select-none" style={{ pointerEvents: "none" }}>
      <div ref={fundo} className="absolute inset-0 bg-background" style={{ pointerEvents: "auto" }} />
      <div ref={barra} className="absolute bottom-[22%] left-1/2 h-0.5 w-[120px] -translate-x-1/2 overflow-hidden rounded-full bg-foreground/10" style={{ opacity: 0 }}>
        <span ref={progresso} className="block h-full bg-primary" style={{ transformOrigin: "0 50%", transform: "scaleX(0)" }} />
      </div>
      <div
        ref={marca}
        className="absolute left-0 top-0 whitespace-nowrap font-medium tracking-tight text-foreground"
        style={{ fontSize: "clamp(34px, 3.4vw, 54px)", transformOrigin: "0 0", willChange: "transform", opacity: 0 }}
      >
        Weliton{" "}
        <span className="font-bold">
          <span ref={de} style={encolhe}>
            <span ref={deMiolo} style={{ display: "inline-block", transformOrigin: "0 50%" }}>De</span>
          </span>
          <span ref={v} style={{ display: "inline-block", transformOrigin: "50% 66%" }}>v</span>
          <span ref={cursor} style={{ ...encolhe, transform: "translateY(0.1em)" }}>_</span>
        </span>
      </div>
    </div>
  );
}
