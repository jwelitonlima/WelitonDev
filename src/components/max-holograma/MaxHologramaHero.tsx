import { MaxAura } from "./MaxAura";
import { MaxHologram } from "./MaxHologram";
import { MaxHologramVideo } from "./MaxHologramVideo";

interface Props {
  /** Classes de tamanho/posição do contêiner (ex.: "aspect-[3/4] max-w-md"). */
  className?: string;
  /** Imagens (memojis de fundo limpo) que viram holograma. Ignorado se `videoSrc` for passado. */
  imagens?: string[];
  /** Qual mostrar agora (sincronize com a saudação pra ciclar as formas). */
  indice?: number;
  /** Vídeo real do M.A.X. (gerado por IA, formato "alfa empilhado"). Se passado, usa vídeo em vez das fotos. */
  videoSrc?: string;
  /** Versão leve do vídeo para celular. */
  videoSrcMobile?: string;
  /** PNG com transparência (1º frame do vídeo), exigido junto com `videoSrc`. */
  videoPoster?: string;
  /** Tempo atual do vídeo (segundos), pra sincronizar texto/legenda com a fala. Só com `videoSrc`. */
  onVideoTime?: (segundos: number) => void;
}

/**
 * Holograma do M.A.X. pronto pro Hero/Sobre: aura orgânica atrás +
 * personagem em holograma na frente, FLUTUANDO, sem moldura e sem fundo.
 * Dois modos:
 *  - `videoSrc`: vídeo real gerado por IA (com fala, gestos e o holograma já
 *    "assado" na imagem por processamento de cor); o canvas só separa
 *    cor/transparência em tempo real.
 *  - `imagens`: modo antigo, fotos paradas que o shader WebGL transforma em
 *    holograma e anima (boca, olhos, cabelo).
 *
 * O contêiner precisa ter um tamanho pelo `className` (ex.: "aspect-[3/4]
 * max-w-md"); a aura e o holograma preenchem esse contêiner.
 */
export function MaxHologramaHero({ className = "", imagens, indice = 0, videoSrc, videoSrcMobile, videoPoster, onVideoTime }: Props) {
  return (
    <div className={`relative ${className}`}>
      <MaxAura state="idle" amplitude={0} intensity={1} />
      {videoSrc ? (
        <MaxHologramVideo src={videoSrc} srcMobile={videoSrcMobile} poster={videoPoster ?? ""} onTime={onVideoTime} className="absolute inset-0" />
      ) : (
        <MaxHologram imagens={imagens} indice={indice} />
      )}
    </div>
  );
}
