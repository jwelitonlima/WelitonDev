import type { ReactNode } from "react";
import { useEffect } from "react";
import TransitionLink from "@/components/TransitionLink";
import Footer from "@/components/Footer";

export const ATUALIZADO_EM = "20 de dezembro de 2026";

/** Dado que ainda falta preencher: aparece destacado no site para não passar despercebido. */
export const Pendente = ({ children }: { children: ReactNode }) => (
  <mark className="rounded bg-amber-200 px-1.5 py-0.5 text-sm font-medium text-amber-950">[{children}]</mark>
);

export const EMAIL_CONTATO = "devweliton7@gmail.com";

export const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="space-y-3">
    <h2 className="text-xl sm:text-2xl font-semibold text-foreground pt-4">{titulo}</h2>
    {children}
  </section>
);

const LINKS = [
  ["/privacidade", "Privacidade"],
  ["/cookies", "Cookies"],
  ["/termos", "Termos de uso"],
] as const;

const LegalLayout = ({ titulo, resumo, children }: { titulo: string; resumo: string; children: ReactNode }) => {
  useEffect(() => { document.title = `${titulo} | Weliton Dev`; }, [titulo]);
  return (
    <main className="section-light">
      <div className="container-wide max-w-3xl py-32 sm:py-40">
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Documentos legais</p>
        <h1 className="text-3xl sm:text-5xl font-semibold text-foreground mb-4">{titulo}</h1>
        <p className="text-sm text-muted-foreground mb-6">Última atualização: {ATUALIZADO_EM}</p>
        <nav aria-label="Documentos legais" className="flex flex-wrap gap-4 mb-8 text-sm">
          {LINKS.map(([to, nome]) => (
            <TransitionLink key={to} to={to} className="link-underline font-medium">{nome}</TransitionLink>
          ))}
        </nav>
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm leading-relaxed mb-10" role="note">
          <span className="font-semibold">Modelo informativo: </span>
          este texto foi elaborado com base na LGPD (Lei 13.709/2018), no Marco Civil da Internet (Lei 12.965/2014) e no
          Guia de Cookies da ANPD, e <strong>recomenda-se revisão jurídica</strong> antes de ser tratado como definitivo.
          Itens entre colchetes amarelos ainda precisam ser preenchidos.
        </p>
        <div className="space-y-5 text-base sm:text-lg leading-relaxed text-foreground [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:leading-relaxed">
          <p className="text-muted-foreground">{resumo}</p>
          {children}
        </div>
      </div>
      <Footer variant="dark" />
    </main>
  );
};

export default LegalLayout;
