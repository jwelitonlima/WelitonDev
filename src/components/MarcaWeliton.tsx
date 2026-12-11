// A logo do Weliton é o próprio nome, igual ao cabeçalho do portfólio (Header.tsx).
export function MarcaWeliton({ className = "" }: { className?: string }) {
  return <span className={`tracking-tight ${className}`}>Weliton <span className="font-bold">Dev</span></span>;
}
