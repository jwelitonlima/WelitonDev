import TransitionLink from "@/components/TransitionLink";
import LegalLayout, { EMAIL_CONTATO, Secao } from "@/components/legal/LegalLayout";
import { lerConsentimento, reabrirBanner } from "@/lib/consent";

const Linha = ({ nome, tipo, para, prazo }: { nome: string; tipo: string; para: string; prazo: string }) => (
  <tr className="border-t border-border align-top">
    <td className="py-2 pr-3 font-mono text-xs sm:text-sm">{nome}</td>
    <td className="py-2 pr-3 text-sm">{tipo}</td>
    <td className="py-2 pr-3 text-sm">{para}</td>
    <td className="py-2 text-sm">{prazo}</td>
  </tr>
);

const Tabela = ({ children }: { children: React.ReactNode }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left">
      <thead>
        <tr className="text-xs uppercase tracking-wider text-muted-foreground">
          <th className="pb-2 pr-3">Nome</th><th className="pb-2 pr-3">Tipo</th><th className="pb-2 pr-3">Finalidade</th><th className="pb-2">Duração</th>
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

const Cookies = () => (
  <LegalLayout
    titulo="Política de Cookies"
    resumo="Cookies e armazenamento local são pequenos arquivos que o site guarda no seu navegador. Aqui está quais usamos e como você controla cada um."
  >
    <Secao titulo="1. Como funciona o seu controle">
      <p>
        Ao entrar no site, um banner pede sua escolha. Você pode <strong>aceitar</strong> ou <strong>recusar</strong> com a mesma facilidade.
        Se recusar, o monitor de visitas não é ligado e os identificadores dele são apagados. Você pode mudar de ideia quando quiser.
      </p>
      <p>
        Sua escolha atual:{" "}
        <strong>{lerConsentimento() === "aceito" ? "aceito" : lerConsentimento() === "recusado" ? "recusado" : "ainda não escolhida"}</strong>.{" "}
        <button type="button" onClick={reabrirBanner} className="link-underline font-medium underline-offset-4">Alterar preferências de cookies</button>
      </p>
    </Secao>

    <Secao titulo="2. Estritamente necessários (sem consentimento)">
      <p>Servem para o site funcionar e guardar a sua escolha. Não rastreiam você.</p>
      <Tabela>
        <Linha nome="consentimento_cookies" tipo="Armazenamento local, próprio" para="Lembrar se você aceitou ou recusou os cookies." prazo="Até você limpar o navegador" />
        <Linha nome="sessão de login (painel /admin)" tipo="Armazenamento local, próprio" para="Manter o dono do site conectado ao painel. Visitantes comuns não recebem." prazo="Sessão" />
      </Tabela>
    </Secao>

    <Secao titulo="3. Estatísticas (só com o seu aceite)">
      <p>
        Alimentam o M.A.X., o monitor de visitas feito pelo próprio dono do site. Servem para saber quais páginas chamam atenção,
        de qual cidade e origem vêm as visitas e se um aparelho voltou. Não são usados para publicidade.
      </p>
      <Tabela>
        <Linha nome="espian_vid" tipo="Armazenamento local, próprio" para="Identificador anônimo do visitante, para reconhecer retorno." prazo="Até você limpar ou recusar" />
        <Linha nome="espian_sid" tipo="Armazenamento da sessão, próprio" para="Identificador da visita atual." prazo="Até fechar a aba" />
        <Linha nome="espian_d" tipo="Cookie, próprio, HttpOnly" para="Reconhecer o aparelho de forma assinada, sem expor dados." prazo="Até 2 anos" />
      </Tabela>
      <p className="text-sm text-muted-foreground">
        O cookie <code>espian_d</code> só é criado pelo servidor depois do aceite. Se você recusar depois de ter aceitado, os itens do
        navegador são apagados na hora; o cookie do servidor expira sozinho, e você pode pedir a exclusão do registro por e-mail.
      </p>
    </Secao>

    <Secao titulo="4. Cookies de terceiros">
      <p>
        Não usamos cookies de publicidade nem redes sociais embutidas. As fontes do Google Fonts são buscadas dos servidores do Google,
        que recebem seu IP nessa requisição (veja a <TransitionLink to="/privacidade" className="link-underline font-medium">Política de Privacidade</TransitionLink>).
      </p>
    </Secao>

    <Secao titulo="5. Como apagar ou bloquear pelo navegador">
      <p>
        Você também pode limpar ou bloquear cookies e armazenamento local nas configurações do Chrome, Safari, Firefox ou Edge.
        Bloquear os necessários pode fazer o banner reaparecer a cada visita.
      </p>
    </Secao>

    <Secao titulo="6. Dúvidas">
      <p>Fale com a gente em <a className="link-underline font-medium" href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>.</p>
    </Secao>
  </LegalLayout>
);

export default Cookies;
