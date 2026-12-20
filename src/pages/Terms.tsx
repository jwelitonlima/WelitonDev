import TransitionLink from "@/components/TransitionLink";
import LegalLayout, { EMAIL_CONTATO, Pendente, Secao } from "@/components/legal/LegalLayout";
import AvisoConfidencialidade from "@/components/legal/AvisoConfidencialidade";

const Terms = () => (
  <LegalLayout
    titulo="Termos de Uso"
    resumo="Regras simples para usar este portfólio e as demonstrações dos projetos."
  >
    <Secao titulo="1. Sobre o site">
      <p>
        Este site é o portfólio profissional de <strong>Weliton</strong> (Weliton Dev), de Picos, Piauí, e apresenta projetos de automação
        e agentes com IA. Ao usá-lo, você concorda com estes termos e com a{" "}
        <TransitionLink to="/privacidade" className="link-underline font-medium">Política de Privacidade</TransitionLink> e a{" "}
        <TransitionLink to="/cookies" className="link-underline font-medium">Política de Cookies</TransitionLink>.
        Responsável: Weliton (<a className="link-underline font-medium" href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>). CPF/CNPJ informado ao titular que solicitar pelo e-mail.
      </p>
    </Secao>

    <Secao titulo="2. Demonstrações dos projetos">
      <ul>
        <li>Os projetos são <strong>demonstrações</strong>, e alguns são protótipos acadêmicos, sem garantia de funcionamento contínuo.</li>
        <li>Dados exibidos nas demos podem ser fictícios ou alterados.</li>
        <li>Não insira dados pessoais reais, de saúde ou sigilosos nas demos. O InteraMed, por exemplo, não substitui avaliação de médico, farmacêutico ou enfermeiro.</li>
      </ul>
      <AvisoConfidencialidade variante="caixa" />
    </Secao>

    <Secao titulo="3. Propriedade intelectual">
      <p>
        Textos, código, marca, layout e imagens do site pertencem ao autor ou a seus licenciantes (Lei 9.610/1998 e Lei 9.279/1996).
        Você pode ver e compartilhar o link, mas não copiar ou redistribuir o conteúdo para fins comerciais sem autorização.
        Projetos com repositório público seguem a licença indicada em cada repositório.
      </p>
    </Secao>

    <Secao titulo="4. Uso adequado">
      <p>É proibido tentar invadir, sobrecarregar ou burlar o site, enviar spam ou conteúdo ilícito pelo formulário, e extrair dados em massa (scraping abusivo).</p>
    </Secao>

    <Secao titulo="5. Contato e propostas">
      <p>
        Mensagens enviadas pelo formulário não criam contrato. Qualquer serviço só vale após proposta e acordo por escrito entre as partes.
      </p>
    </Secao>

    <Secao titulo="6. Limitação de responsabilidade">
      <p>
        O site é oferecido “como está”. Fazemos o possível para mantê-lo correto e disponível, mas não respondemos por indisponibilidades,
        erros em demos ou decisões tomadas com base nelas, nos limites da lei e do Código de Defesa do Consumidor, quando aplicável.
        Links para sites de terceiros são de responsabilidade deles.
      </p>
    </Secao>

    <Secao titulo="7. Alterações, lei e foro">
      <p>
        Estes termos podem mudar; a data no topo indica a revisão vigente. Aplica-se a lei brasileira, com foro na comarca de{" "}
        <Pendente>confirmar comarca, ex.: Picos/PI</Pendente>, ressalvado o direito do consumidor de ajuizar ação em seu domicílio.
      </p>
      <p>Dúvidas: <a className="link-underline font-medium" href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>.</p>
    </Secao>
  </LegalLayout>
);

export default Terms;
