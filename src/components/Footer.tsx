import { useState, useEffect } from "react";
import TransitionLink from "./TransitionLink";
import { reabrirBanner } from "@/lib/consent";

const Footer = ({ variant = "dark" }: { variant?: "dark" | "light" }) => {
  const [time, setTime] = useState("");
  
  // Pega a versão do package.json (injetada pelo Vite)
  const pkgVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
  
  // Pega o ano atual do sistema (ex: 2026)
  const currentYear = new Date().getFullYear();
  
  // Combina os dois (ex: v.2026.1.0.0)
  const displayVersion = `v.${currentYear}.${pkgVersion}`;

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          timeZoneName: "short",
        })
      );
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  const isDark = variant === "dark";
  const textMain = isDark ? "text-dark-fg" : "text-foreground";
  const textMuted = isDark ? "text-dark-fg/50" : "text-muted-foreground";
  const borderColor = isDark ? "border-dark-fg/10" : "border-border";
  const bg = isDark ? "section-dark" : "section-light";

  return (
    <footer className={`${bg} py-10`}>
      <div className="container-wide">
        {/* CTA */}
        <div className="text-center py-12 sm:py-16 md:py-24">
          <p className={`text-sm uppercase tracking-widest mb-4 sm:mb-6 ${textMuted}`}>
            Próximo passo
          </p>
          <h2 className={`text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-semibold tracking-[-0.04em] mb-8 sm:mb-10 ${textMain}`}>
            Tem um processo manual<br />te consumindo tempo?
          </h2>
          <TransitionLink
            to="/contato"
            className="btn-primary-circle w-32 h-32 sm:w-40 sm:h-40 text-xs sm:text-sm font-semibold hover:scale-110"
          >
            Vamos resolver
          </TransitionLink>
        </div>

        {/* Bottom bar */}
        <div className={`border-t ${borderColor} pt-6 flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center`}>
          <div className="flex items-center justify-between sm:justify-start gap-6">
            <span className={`text-xs ${textMuted}`}>VERSÃO</span>
            <span className={`text-xs ${textMain}`}>{displayVersion}</span>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-6">
            <span className={`text-xs ${textMuted}`}>HORA LOCAL</span>
            <span className={`text-xs ${textMain}`}>{time}</span>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-6">
            <span className={`text-xs ${textMuted}`}>REDES</span>
            <div className="flex flex-wrap justify-end gap-x-4 gap-y-1">
              <a href="https://github.com/jwelitonlima" target="_blank" rel="noopener noreferrer" className={`text-xs link-underline ${textMain}`}>
                GitHub
              </a>
              <a href="https://www.linkedin.com/in/jweliton" target="_blank" rel="noopener noreferrer" className={`text-xs link-underline ${textMain}`}>
                LinkedIn
              </a>
            </div>
          </div>
        </div>

        {/* Links legais: sempre em uma linha, centralizados */}
        <nav aria-label="Links legais" className={`mt-5 pb-10 sm:pb-0 flex flex-nowrap items-center justify-center gap-x-3 sm:gap-x-6 whitespace-nowrap ${textMuted}`}>
              <TransitionLink to="/privacidade" className={`text-[clamp(9.5px,2.8vw,12px)] sm:text-xs link-underline ${textMain}`}>
                Privacidade
              </TransitionLink>
              <TransitionLink to="/cookies" className={`text-[clamp(9.5px,2.8vw,12px)] sm:text-xs link-underline ${textMain}`}>
                Cookies
              </TransitionLink>
              <TransitionLink to="/termos" className={`text-[clamp(9.5px,2.8vw,12px)] sm:text-xs link-underline ${textMain}`}>
                Termos
              </TransitionLink>
              <button type="button" onClick={reabrirBanner} className={`text-[clamp(9.5px,2.8vw,12px)] sm:text-xs link-underline ${textMain}`}>
                Preferências de cookies
              </button>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;