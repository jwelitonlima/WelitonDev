# Weliton Dev — Portfólio

Portfólio de José Weliton de Lima, de Picos (PI). Construo automações e agentes com LLMs, n8n e Python, e as interfaces para usá-los no dia a dia.

Online: **https://weliton-dev.vercel.app**

## Projetos

| Projeto | O que é | Código |
| --- | --- | --- |
| **EspIAn** | Telemetria e alertas deste próprio portfólio: cada visita vira um relatório no Telegram e uma linha no banco, com painel privado, agente de IA (Gemini) para perguntar sobre as visitas e demo pública com dados fictícios. Desenvolvido em parceria com o Claude. | este repositório |
| **InteraMed** | Protótipo acadêmico (MVP em validação, sem validação clínica), mobile-first, para apoiar a enfermagem na checagem de interações entre medicamentos. A IA só lê a receita; a gravidade vem de regras e de uma base local curada a partir de bulas e literatura; quando o par não está na base local, o app estima a gravidade a partir de palavras-chave da bula do OpenFDA (estimativa, não classificação oficial). Não substitui a avaliação profissional. | [interamed-v-2-0](https://github.com/jwelitonlima/interamed-v-2-0) |
| **FreteAI** | Agente no n8n que analisa risco de atraso em fretes e avisa o gestor pelo Telegram, com dashboard em React. Projeto acadêmico com dados públicos do Kaggle. | [frete-ai-agent](https://github.com/jwelitonlima/frete-ai-agent) |
| **Dashboard Insights** | Pipeline em Python e Pandas com dashboard em Streamlit, e um LLM que escreve o relatório executivo. Dados públicos do Kaggle. | [projeto-delivery-data](https://github.com/jwelitonlima/projeto-delivery-data) |

## EspIAn, em resumo

1. Um rastreador leve no navegador envia os eventos da visita para `api/collect.ts` (função serverless na Vercel).
2. A função grava no Supabase (PostgreSQL com segurança por linha) e avisa pelo Telegram.
3. O reconhecimento de aparelhos que voltam usa cookie assinado e características do navegador. O IP é guardado apenas como hash.
4. O painel privado (`/admin`) usa Supabase Auth, e só o e-mail do administrador enxerga os dados.
5. Todo dia de manhã, `api/report.ts` roda por cron e envia o resumo do dia anterior.
6. O painel tem a aba “Pergunte à IA”: `api/agent.ts` confere o login, e o Gemini (function calling) escolhe entre cinco ferramentas de leitura, cujos números são calculados em código. A IA só explica; nunca escreve no banco.
7. O resumo diário ganha 2 frases de análise do Gemini; se o texto trouxer um número que não está nos dados, ele é descartado.
8. A demonstração pública, em `/projetos/espian`, roda o mesmo painel com dados 100% fictícios (as respostas da aba de IA são exemplos calculados, sem IA).

Transparência: este site coleta dados de visita (aparelho, cidade aproximada, páginas e cliques) para o EspIAn. O EspIAn foi desenvolvido em parceria com o Claude (Anthropic): a IA escreveu o código a partir do que o autor pediu, e o autor testou em produção. Ao usar o agente, só contagens e nomes de cidade, origem e página são enviados ao Gemini (nada de IP, aparelho ou apelido).

## Tecnologias

- **Front-end:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Framer Motion, React Router
- **Back-end:** Vercel Functions, Supabase (PostgreSQL, Auth e RLS), Telegram Bot API
- **Hospedagem:** Vercel

## Rodando localmente

```bash
git clone https://github.com/jwelitonlima/WelitonDev.git
cd WelitonDev
npm install
npm run dev
```

Abra o endereço mostrado no terminal (geralmente http://localhost:8080).

### Variáveis de ambiente

Crie um `.env.local` na raiz (nunca versione esse arquivo). Os valores não estão no repositório.

| Onde | Variáveis |
| --- | --- |
| Front-end (build) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (chave publishable), `VITE_N8N_WEBHOOK_URL` (opcional, demo do FreteAI) |
| Servidor (Vercel) | `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `ESPIAN_SALT`, `CRON_SECRET`, `ADMIN_URL`, `GEMINI_API_KEY` (opcional: ativa o agente e a análise), `GEMINI_MODEL` (opcional) |

As tabelas e as políticas de acesso do EspIAn estão em `supabase/phase2.sql`.

## Estrutura

```text
api/                       funções serverless (collect.ts, report.ts, agent.ts)
src/pages/                 páginas (Home, Projetos, Sobre, Contato, Admin, FreteAI)
src/components/espian/     painel do EspIAn (usado no /admin e na demo)
src/data/                  textos e catálogo dos projetos
supabase/                  SQL do banco
```

## Deploy

Hospedado na Vercel, com deploy pela CLI (`vercel --prod`).

## Licença

Uso pessoal. Fique à vontade para se inspirar no código, mas, por favor, não copie os textos nem os projetos.

Desenvolvido por Weliton Lima.
