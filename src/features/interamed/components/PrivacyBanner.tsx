// src/features/interamed/components/PrivacyBanner.tsx
import { useState, useEffect } from "react";
import { ShieldAlert, X } from "lucide-react";

export function PrivacyBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem("interamed-privacy-seen")) setIsVisible(true);
  }, []);

  const handleDismiss = () => {
    sessionStorage.setItem("interamed-privacy-seen", "true");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 animate-in slide-in-from-bottom-10">
      <div className="mx-auto max-w-md bg-black text-white p-4 rounded-2xl shadow-2xl flex items-start gap-3">
        <ShieldAlert className="text-amber-400 shrink-0 mt-0.5" size={20} />
        <div className="flex-1">
          <p className="text-[11px] font-bold leading-relaxed">
            <strong className="text-amber-400">Protótipo acadêmico, sem validação clínica</strong>
            <br />
            Não substitui a avaliação de enfermeiro, farmacêutico ou médico. Não use dados reais de pacientes:
            a lista de remédios fica só nesta aba (apagada após 15 min sem uso), mas as fotos de receita são
            processadas por IA de terceiros (Groq).
          </p>
        </div>
        <button onClick={handleDismiss} className="p-1 hover:bg-gray-800 rounded-full" aria-label="Fechar aviso">
          <X size={16} className="text-gray-400" />
        </button>
      </div>
    </div>
  );
}
