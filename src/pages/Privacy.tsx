import TransitionLink from "@/components/TransitionLink";
import Footer from "@/components/Footer";

// Aviso de privacidade: explica o que o EspIAn (monitor de visitas deste site) coleta.
const Privacy = () => (
  <main className="section-light">
    <div className="container-wide max-w-3xl py-32 sm:py-40">
      <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Privacidade</p>
      <h1 className="text-3xl sm:text-5xl font-semibold text-foreground mb-8">O que este site coleta</h1>
      <div className="space-y-5 text-base sm:text-lg leading-relaxed text-foreground">
        <p>
          Este portfólio usa o EspIAn, um monitor de visitas que eu mesmo construí. Ele registra como o site é usado
          para eu entender quem chega até aqui e o que chama atenção.
        </p>
        <p className="font-medium">O que é registrado em cada visita:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>páginas abertas, tempo ativo, profundidade de rolagem e cliques em botões e links;</li>
          <li>dados do aparelho e do navegador (modelo, sistema, tamanho de tela, idioma, fuso horário e características técnicas do navegador), usados para reconhecer um aparelho que volta;</li>
          <li>cidade aproximada e o site de origem da visita;</li>
          <li>um identificador salvo no seu navegador (armazenamento local e cookie assinado).</li>
        </ul>
        <p>
          O endereço IP não é guardado em texto: fica apenas como hash. Os dados ficam em um banco privado (Supabase),
          visível só para mim, e um resumo de cada visita chega a mim pelo Telegram. Quando uso a IA do painel (Gemini),
          só vão contagens e nomes de cidade, origem e página, nunca IP, aparelho ou identificador.
        </p>
        <p>
          Os dados não são vendidos nem compartilhados para publicidade. Se quiser que os dados da sua visita sejam
          apagados, ou tiver qualquer dúvida, fale comigo pela página de{" "}
          <TransitionLink to="/contato" className="link-underline font-medium">contato</TransitionLink>.
        </p>
      </div>
    </div>
    <Footer variant="dark" />
  </main>
);

export default Privacy;
