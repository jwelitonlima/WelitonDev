import TransitionLink from "@/components/TransitionLink";
import LegalLayout, { EMAIL_CONTATO, Pendente, Secao } from "@/components/legal/LegalLayout";
import AvisoConfidencialidade from "@/components/legal/AvisoConfidencialidade";

// Política de Privacidade (LGPD, Lei 13.709/2018).
const Privacy = () => (
  <LegalLayout
    titulo="Política de Privacidade"
    resumo="Explica, em linguagem simples, quais dados pessoais este portfólio trata, para quê, com que base legal e como você exerce seus direitos."
  >
    <Secao titulo="1. Quem é o controlador">
      <p>
        O controlador dos dados é <strong>Weliton</strong> (Weliton Dev), profissional autônomo de Picos, Piauí, Brasil.
        Nome completo: <Pendente>nome completo</Pendente>. CPF/CNPJ: <Pendente>CPF ou CNPJ</Pendente>.
      </p>
      <p>
        Canal de contato e do encarregado (DPO): <a className="link-underline font-medium" href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>.
        Por ser pessoa física/profissional individual, o próprio controlador atua como encarregado
        (<Pendente>confirmar se mantém assim ou se nomeará outra pessoa</Pendente>).
      </p>
    </Secao>

    <Secao titulo="2. Dados que coletamos">
      <p className="font-medium">a) Formulário de contato e briefing (você fornece):</p>
      <ul>
        <li>nome, e-mail, empresa, WhatsApp (quando informado), serviços de interesse e a mensagem;</li>
        <li>no briefing: respostas e arquivos que você optar por enviar (por exemplo, logotipo).</li>
      </ul>
      <p className="font-medium">b) Monitor de visitas M.A.X. (coletado automaticamente, <u>somente após o seu aceite de cookies</u>):</p>
      <ul>
        <li>páginas abertas, tempo ativo, profundidade de rolagem e cliques;</li>
        <li>dados técnicos do aparelho e do navegador (modelo, sistema, tamanho de tela, idioma, fuso horário e características do navegador), usados para reconhecer um aparelho que volta;</li>
        <li>cidade aproximada, site de origem da visita e endereço IP, que é guardado apenas como <em>hash</em> (não em texto legível);</li>
        <li>identificadores salvos no seu navegador (armazenamento local e cookie).</li>
      </ul>
      <p className="font-medium">c) Dados técnicos de funcionamento (sempre):</p>
      <ul>
        <li>endereço IP e dados de requisição tratados pela hospedagem (Vercel) para entregar o site e garantir segurança;</li>
        <li>ao carregar fontes do Google Fonts, seu IP é recebido pelo Google.</li>
      </ul>
      <p>Não coletamos dados pessoais sensíveis (art. 5º, II, da LGPD) nem dados de crianças.</p>
    </Secao>

    <Secao titulo="3. Para que usamos e qual a base legal">
      <ul>
        <li><strong>Responder seu contato e propostas</strong>: execução de procedimentos preliminares a contrato, a pedido do titular (art. 7º, V).</li>
        <li><strong>Entender como o site é usado (M.A.X.)</strong>: consentimento (art. 7º, I), que você dá ou recusa no banner de cookies e pode retirar quando quiser.</li>
        <li><strong>Segurança, prevenção a fraudes e a spam</strong> (limite de envios, filtros do formulário): legítimo interesse (art. 7º, IX).</li>
        <li><strong>Cumprir obrigações legais</strong>, como guardar registros de acesso quando a lei exigir (art. 7º, II; Marco Civil da Internet).</li>
      </ul>
    </Secao>

    <Secao titulo="4. Com quem compartilhamos">
      <p>Os dados não são vendidos nem usados para publicidade. Usamos prestadores (operadores) apenas para o funcionamento do site:</p>
      <ul>
        <li><strong>Vercel</strong>: hospedagem do site e das funções do servidor;</li>
        <li><strong>Supabase</strong>: banco de dados privado onde ficam visitas e briefings, visível só ao controlador;</li>
        <li><strong>Web3Forms</strong>: entrega das mensagens do formulário de contato por e-mail;</li>
        <li><strong>Telegram</strong>: aviso interno ao controlador sobre novas visitas e briefings;</li>
        <li><strong>Google (Gemini)</strong>: análise no painel interno, recebendo apenas contagens e nomes de cidade, origem e página, nunca IP, aparelho ou identificador;</li>
        <li><strong>Google Fonts</strong>: fontes de texto.</li>
      </ul>
      <p>
        Alguns desses prestadores ficam no exterior, o que caracteriza transferência internacional de dados (art. 33 da LGPD),
        feita com base nas cláusulas e garantias oferecidas por eles. <Pendente>revisar contratos/termos de cada prestador</Pendente>
      </p>
    </Secao>

    <Secao titulo="5. Por quanto tempo guardamos">
      <ul>
        <li>Mensagens de contato e briefings: pelo tempo necessário para atender o pedido e, depois, por até <Pendente>prazo, ex.: 12 meses</Pendente>, salvo se virarem contrato.</li>
        <li>Dados do M.A.X.: por até <Pendente>prazo, ex.: 12 meses</Pendente>, ou até você retirar o consentimento e pedir a exclusão.</li>
        <li>Registros exigidos por lei: pelo prazo legal.</li>
      </ul>
    </Secao>

    <Secao titulo="6. Seus direitos (art. 18 da LGPD)">
      <p>Você pode pedir, a qualquer momento e gratuitamente:</p>
      <ul>
        <li>confirmação de que tratamos seus dados e acesso a eles;</li>
        <li>correção de dados incompletos, inexatos ou desatualizados;</li>
        <li>anonimização, bloqueio ou eliminação de dados desnecessários ou tratados fora da lei;</li>
        <li>portabilidade, quando regulamentada pela ANPD;</li>
        <li>eliminação dos dados tratados com base no consentimento;</li>
        <li>informação sobre com quem compartilhamos os dados;</li>
        <li>informação sobre a possibilidade de não consentir e suas consequências;</li>
        <li>retirada do consentimento (o mesmo clique do banner, em “Preferências de cookies” no rodapé);</li>
        <li>revisão de decisões automatizadas, se houver.</li>
      </ul>
      <p>
        Para exercer qualquer direito, escreva para <a className="link-underline font-medium" href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>{" "}
        ou use a página de <TransitionLink to="/contato" className="link-underline font-medium">contato</TransitionLink>.
        Respondemos em até 15 dias. Se achar que seus dados foram tratados de forma irregular, você também pode reclamar
        à Autoridade Nacional de Proteção de Dados (ANPD), em <a className="link-underline font-medium" href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer">gov.br/anpd</a>.
      </p>
    </Secao>

    <Secao titulo="7. Segurança">
      <p>
        Usamos conexão criptografada (HTTPS), banco de dados privado com acesso restrito, IP guardado só como hash e
        segredos fora do código. Nenhum sistema é 100% seguro; em caso de incidente que possa causar risco relevante,
        avisaremos os titulares e a ANPD, como manda o art. 48 da LGPD.
      </p>
    </Secao>

    <Secao titulo="8. Dados de projetos exibidos no portfólio">
      <p>
        Os projetos mostrados aqui podem usar dados artificiais ou alterados, para preservar a confidencialidade de clientes
        e de visitantes reais do site:
      </p>
      <div className="space-y-3">
        <AvisoConfidencialidade variante="caixa" />
        <AvisoConfidencialidade variante="caixa" texto="Dados artificiais para preservar os verdadeiros visitantes do site." />
      </div>
    </Secao>

    <Secao titulo="9. Cookies e mudanças nesta política">
      <p>
        Detalhes sobre cookies estão na <TransitionLink to="/cookies" className="link-underline font-medium">Política de Cookies</TransitionLink>.
        Podemos atualizar esta política; a data no topo mostra a última revisão.
      </p>
    </Secao>
  </LegalLayout>
);

export default Privacy;
