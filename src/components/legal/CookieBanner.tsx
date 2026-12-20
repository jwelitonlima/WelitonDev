import { useEffect, useState } from "react";
import TransitionLink from "@/components/TransitionLink";
import { aoMudarConsentimento, lerConsentimento, salvarConsentimento } from "@/lib/consent";

// Banner de consentimento: "Aceitar" e "Recusar" com o mesmo destaque; nada é rastreado antes da escolha.
const CookieBanner = () => {
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    setAberto(lerConsentimento() === null);
    return aoMudarConsentimento((v) => setAberto(v === null));
  }, []);

  if (!aberto) return null;

  const btn = "min-h-11 rounded-full border border-border px-5 py-2 text-sm font-medium transition-colors hover:bg-secondary";

  return (
    <div role="dialog" aria-labelledby="cookie-titulo" aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-3xl rounded-2xl border border-border bg-background p-3 shadow-2xl sm:p-5">
      <p id="cookie-titulo" className="mb-1 text-sm font-semibold text-foreground">Cookies e privacidade</p>
      <p className="mb-3 text-xs leading-snug text-muted-foreground sm:mb-4 sm:text-sm sm:leading-relaxed">
        Uso um monitor de visitas próprio para entender como o site é usado. Ele só liga se você aceitar, e você pode mudar depois.
        Veja a <TransitionLink to="/cookies" className="underline">Política de Cookies</TransitionLink> e a{" "}
        <TransitionLink to="/privacidade" className="underline">Política de Privacidade</TransitionLink>.
      </p>
      <div className="flex gap-2 sm:justify-end [&>button]:flex-1 sm:[&>button]:flex-none">
        <button type="button" className={`${btn} bg-background text-foreground`} onClick={() => salvarConsentimento("recusado")}>Recusar</button>
        <button type="button" className={`${btn} bg-background text-foreground`} onClick={() => salvarConsentimento("aceito")}>Aceitar</button>
      </div>
    </div>
  );
};

export default CookieBanner;
