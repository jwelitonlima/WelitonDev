import { motion, AnimatePresence } from "framer-motion";

interface Props {
  /** Imagens (cenas de fundo limpo) que ciclam no feed. */
  imagens: string[];
  /** Qual mostrar agora. */
  indice: number;
  alt?: string;
}

/**
 * "Feed holográfico": trata uma imagem retangular (ex.: o memoji do Sobre, que
 * é uma cena com notebook) como se fosse uma tela/projeção de holograma.
 *
 * Diferente do holograma flutuante do Hero (que recorta o fundo), aqui a
 * imagem continua retangular dentro do card. O efeito é por CSS: deixa a cena
 * em tons de cinza, tinge de azul ciano (mix-blend preservando a forma),
 * sobrepõe scanlines e uma leve cintilação. Leve, sem WebGL.
 *
 * Preenche o contêiner pai (que deve ser `relative` e ter tamanho).
 */
export function HologramaFeed({ imagens, indice, alt = "" }: Props) {
  const i = Math.min(indice, imagens.length - 1);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ animation: "maxFeedFlicker 6s steps(1) infinite" }}>
      <style>{`
        @keyframes maxFeedScan { from { background-position-y: 0 } to { background-position-y: 6px } }
        @keyframes maxFeedFlicker {
          0%,100% { opacity: 1 } 7% { opacity: .9 } 8% { opacity: 1 }
          41% { opacity: .94 } 43% { opacity: 1 } 72% { opacity: .9 } 74% { opacity: 1 }
        }
      `}</style>

      <AnimatePresence mode="wait">
        <motion.img
          key={i}
          initial={{ opacity: 0, scale: 1.06, filter: "blur(10px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.97, filter: "blur(10px)" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          src={imagens[i]}
          alt={alt}
          className="w-full h-full object-cover grayscale contrast-[1.12] brightness-110"
        />
      </AnimatePresence>

      {/* tinge de ciano preservando a luminância (vira "holograma azul") */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-color"
        style={{ background: "linear-gradient(180deg, rgba(90,200,255,0.9), rgba(120,170,255,0.9))" }}
      />
      {/* brilho central suave */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-screen"
        style={{ background: "radial-gradient(120% 120% at 50% 40%, rgba(120,220,255,0.16), transparent 70%)" }}
      />
      {/* scanlines deslizando */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-screen"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, rgba(180,235,255,0.12) 0px, rgba(180,235,255,0.12) 1px, transparent 2px, transparent 4px)",
          animation: "maxFeedScan 1.3s linear infinite",
        }}
      />
      {/* vinheta de borda, dá profundidade de "tela" */}
      <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: "inset 0 0 70px rgba(10,40,80,0.55)" }} />
    </div>
  );
}
