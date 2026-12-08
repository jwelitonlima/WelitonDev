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

  // No mobile ocupa a tela inteira; no desktop, celular (phone) ou janela larga (wide)
  const sizeClass =
    variant === "phone"
      ? "w-full h-[100dvh] sm:w-[400px] sm:h-[min(860px,92vh)] sm:rounded-[2rem]"
      : "w-full h-[100dvh] sm:h-[85vh] max-w-6xl sm:rounded-xl";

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
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: "spring", duration: 0.5 }}
            className={`relative ${sizeClass} bg-background overflow-hidden shadow-2xl flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
