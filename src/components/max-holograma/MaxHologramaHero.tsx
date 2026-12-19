import { MaxAura } from "./MaxAura";
import { MaxHologram } from "./MaxHologram";

interface Props {
  /** Classes de tamanho/posição do contêiner (ex.: "aspect-[3/4] max-w-md"). */
  className?: string;
  /** Imagens (memojis de fundo limpo) que viram holograma. */
  imagens?: string[];
  /** Qual mostrar agora (sincronize com a saudação pra ciclar as formas). */
  indice?: number;
}

/**
 * Holograma do M.A.X. pronto pro Hero/Sobre: aura orgânica atrás +
 * personagem em holograma na frente, FLUTUANDO, sem moldura e sem fundo (o
 * canvas é transparente). Passe várias `imagens` pra ele ciclar as formas.
 *
 * O contêiner precisa ter um tamanho pelo `className` (ex.: "aspect-[3/4]
 * max-w-md"); a aura e o holograma preenchem esse contêiner.
 */
export function MaxHologramaHero({ className = "", imagens, indice = 0 }: Props) {
  return (
    <div className={`relative ${className}`}>
      <MaxAura state="idle" amplitude={0} intensity={1} />
      <MaxHologram imagens={imagens} indice={indice} />
    </div>
  );
}
