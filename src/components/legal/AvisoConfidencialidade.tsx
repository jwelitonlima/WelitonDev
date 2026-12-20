import { Lock } from "lucide-react";

// Único lugar onde moram os textos do aviso de confidencialidade/LGPD. Usado em todo o site.
export const TEXTO_DADOS_ARTIFICIAIS = "Dados artificiais para preservar os verdadeiros visitantes do site";
export const TEXTO_CONFIDENCIALIDADE =
  "Alguns dados deste projeto foram alterados para preservar a confidencialidade do cliente, conforme a LGPD.";

type Props = {
  /** selo: etiqueta curta | caixa: bloco com "Aviso:" | faixa: barra compacta (topo de modal) */
  variante?: "selo" | "caixa" | "faixa";
  /** texto próprio (ex.: aviso de outro projeto); sem isto, usa o padrão da variante */
  texto?: string;
  className?: string;
};

const AvisoConfidencialidade = ({ variante = "caixa", texto, className = "" }: Props) => {
  if (variante === "selo") {
    return (
      <span className={`ea-badge ${className}`} role="note">
        <Lock size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} aria-hidden />
        {texto ?? TEXTO_DADOS_ARTIFICIAIS}
      </span>
    );
  }
  const base = "border-amber-500/40 bg-amber-500/10 text-foreground";
  if (variante === "faixa") {
    return (
      <p role="note" className={`shrink-0 border-b ${base} px-4 py-2 text-[11px] sm:text-xs leading-snug ${className}`}>
        <span className="font-semibold">Aviso: </span>{texto ?? TEXTO_CONFIDENCIALIDADE}
      </p>
    );
  }
  return (
    <p role="note" className={`max-w-md rounded-lg border ${base} px-4 py-3 text-xs sm:text-sm leading-relaxed ${className}`}>
      <span className="font-semibold">Aviso: </span>{texto ?? TEXTO_CONFIDENCIALIDADE}
    </p>
  );
};

export default AvisoConfidencialidade;
