import { motion, AnimatePresence } from "framer-motion";
import { X, ExternalLink } from "lucide-react";
import { useEffect } from "react";

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  url: string;
  title: string;
  /** "phone": tamanho de celular no desktop (app mobile-first). "wide": janela larga. */
  variant?: "phone" | "wide";
  /** Aviso mostrado acima do app (ex.: limites clínicos e de privacidade). */
  disclaimer?: string;
}

export const DemoModal = ({ isOpen, onClose, url, title, variant = "wide", disclaimer }: DemoModalProps) => {
  // Bloqueia o scroll do fundo e fecha com Esc enquanto o modal estiver aberto
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  const isPhone = variant === "phone";

  // Tela pequena: ocupa tudo, sem moldura (já é a tela real). A partir de sm,
  // vira mockup de dispositivo: celular (phone) ou laptop (wide).
  const sizeClass = isPhone
    ? "w-full h-[100dvh] sm:w-[380px] sm:h-[min(820px,88vh)]"
    : "w-full h-[100dvh] sm:h-[78vh] sm:max-h-[720px] max-w-5xl";

  const bezelClass = isPhone
    ? "sm:rounded-[2.8rem] sm:border-[10px] sm:border-[#1a1a1a] sm:shadow-[0_0_0_2px_#3a3a3a]"
    : "sm:rounded-t-xl sm:border-x-[10px] sm:border-t-[10px] sm:border-[#1a1a1a]";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm sm:p-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`Demo de ${title}`}
        >
          <div className="flex flex-col items-center">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: "spring", duration: 0.5 }}
              className={`relative ${sizeClass} ${bezelClass} bg-background overflow-hidden shadow-2xl flex flex-col`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Notch do celular (só aparece no mockup, a partir de sm) */}
              {isPhone && (
                <div className="hidden sm:flex absolute top-0 inset-x-0 h-5 items-center justify-center z-20 pointer-events-none">
                  <div className="w-20 h-4 bg-[#1a1a1a] rounded-b-xl" />
                </div>
              )}

              {/* Barra de janela estilo laptop (só aparece no mockup wide, a partir de sm) */}
              {!isPhone && (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#1a1a1a] shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                </div>
              )}

              {/* Cabeçalho */}
              <div className="flex items-center justify-between p-3 sm:p-4 border-b border-border bg-background z-10 shrink-0">
                <h3 className="font-semibold text-sm sm:text-base text-foreground truncate pr-2">
                  {title} <span className="hidden sm:inline">- Demo</span>
                </h3>

                <div className="flex items-center gap-2">
                  {/* Alternativa: abrir o app numa aba própria */}
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-secondary text-foreground hover:bg-secondary/80 transition-colors text-xs font-medium whitespace-nowrap"
                    title="Abrir em nova aba"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Nova aba</span>
                  </a>

                  <button
                    onClick={onClose}
                    className="p-2 rounded-full bg-secondary hover:bg-secondary/80 transition-colors text-foreground"
                    aria-label="Fechar demo"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {disclaimer && (
                <p
                  role="note"
                  className="shrink-0 border-b border-amber-500/40 bg-amber-500/10 px-4 py-2 text-[11px] sm:text-xs leading-snug text-foreground"
                >
                  <span className="font-semibold">Aviso: </span>
                  {disclaimer}
                </p>
              )}

              {/* App embutido */}
              <div className="flex-1 w-full bg-slate-100 relative overflow-hidden">
                <iframe
                  src={url}
                  title={`Demo de ${title}`}
                  className="w-full h-full border-0 absolute inset-0"
                  allow="camera; clipboard-write"
                  style={{ touchAction: "pan-y" }}
                />
              </div>

              {/* Home indicator do celular */}
              {isPhone && (
                <div className="hidden sm:flex absolute bottom-1.5 inset-x-0 justify-center z-20 pointer-events-none">
                  <div className="w-28 h-1 bg-foreground/30 rounded-full" />
                </div>
              )}
            </motion.div>

            {/* Base do laptop (só aparece no mockup wide, a partir de sm) */}
            {!isPhone && (
              <div
                className="hidden sm:block w-full max-w-5xl h-4 rounded-b-xl shadow-[0_15px_30px_rgba(0,0,0,0.4)]"
                style={{ background: "linear-gradient(to bottom, #9ca3af, #4b5563)" }}
              >
                <div className="mx-auto w-24 h-1.5 bg-gray-700 rounded-b-md" />
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
