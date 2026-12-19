// src/data/espian-project.ts — entrada do M.A.X. no catálogo de projetos
// Mantém o projeto separado de `src/data/projects.ts` para não mexer na sua lista atual:
// `catalog` = M.A.X. (primeiro) + todos os projetos existentes. Use `catalog` no lugar de `allProjects`
// em Work.tsx e ProjectDetail.tsx (já está assim nas versões entregues).

import { allProjects, type Project } from "@/data/projects";

export const ESPIAN_SLUG = "espian";

// `as Project`: se o seu tipo tiver campos extras obrigatórios que eu não conheço, preencha-os aqui.
export const espianProject = {
  slug: ESPIAN_SLUG,
  title: "M.A.X.: Matriz de Automação e Execução",
  client: "Projeto próprio",
  location: "Picos, PI",
  year: "2026",
  services: "IA, Automação & Painel",
  repoUrl: "https://github.com/jwelitonlima/WelitonDev",
  category: "data",
  deviceType: "desktop",
  image: "",
  description:
    "M.A.X. é o agente que eu mesmo construí pra cuidar do meu portfólio, e ele aparece ao vivo na página Sobre fazendo três tarefas, uma atrás da outra. " +
    "Primeiro avisa quais fretes estão com risco de atraso (o mesmo agente do FreteAI, analisando de verdade o dataset público do projeto). " +
    "Depois conta quantas pessoas visitaram o portfólio hoje, com dado real e agregado, vindo do meu próprio sistema de monitoramento de visitas. " +
    "Por fim, confere se alguma credencial minha vazou; essa parte ainda roda com dados de exemplo, enquanto termino a checagem real. " +
    "Por trás da contagem de visitas tem um sistema completo: cada visita vira um relatório único no Telegram e fica registrada em um painel privado, " +
    "com reconhecimento de aparelhos que voltam, linha do tempo de ações e gráficos de visitas. Todo dia de manhã, um resumo automático compara o dia anterior com o que veio antes. " +
    "Um agente de IA (Gemini) dentro do painel responde, em português, perguntas sobre as visitas. " +
    "Roda em infraestrutura própria e fica no ar o tempo todo, sem depender de plano de teste de nenhuma ferramenta. " +
    "Foi desenvolvido em parceria com o Claude (IA da Anthropic): a IA escreveu o código a partir do que eu pedi, e eu testei em produção e apontei cada problema até funcionar.",
  challenge:
    "Ferramentas prontas de métricas mostram números agregados, mas não respondem perguntas práticas: esse aparelho já esteve aqui antes? " +
    "Quem abriu a demonstração de um projeto? E só mostrar isso em texto parado não convence ninguém de que o agente funciona de verdade; " +
    "precisava de uma cena ao vivo, com o M.A.X. fazendo as tarefas na hora. Ao mesmo tempo, o portfólio é público, então o painel real precisa ficar trancado, " +
    "a vitrine do projeto não pode expor dados de ninguém, e as tarefas que rodam ao vivo na página não podem depender de dado real de terceiro.",
  solution:
    "Um rastreador leve no front-end envia os eventos para uma função serverless na Vercel, que grava no Supabase (PostgreSQL com segurança por linha) " +
    "e avisa pelo Telegram em tempo real. O reconhecimento de aparelhos combina cookie assinado, identificação do navegador e rede, " +
    "guardando o IP apenas como hash. O painel usa login do Supabase Auth; a demonstração desta página roda o mesmo painel com dados 100% fictícios. " +
    "O agente de visitas usa function calling: o Gemini escolhe entre cinco ferramentas fixas e só de leitura, e os números são calculados em código, nunca pelo modelo. " +
    "Textos vindos de visitantes são tratados como dados (higienizados e nunca como instruções), o resumo diário descarta qualquer número da IA que não esteja nos dados, " +
    "e nada de IP, aparelho ou apelido vai ao modelo. " +
    "Na cena ao vivo da página Sobre, a tarefa de fretes chama de verdade o mesmo agente do FreteAI (Groq, Llama), analisando o dataset público do projeto " +
    "numa função serverless própria, sem expor chave nenhuma no navegador; a tarefa de vazamentos ainda está em construção e por enquanto mostra dados de exemplo, " +
    "até eu terminar a checagem real (hash local e comparação por k-anonimato, sem nunca enviar a senha em texto puro).",
  result:
    "Está no ar recebendo as visitas reais deste portfólio: cada visita gera um único relatório no Telegram, editado no mesmo balão, " +
    "e o resumo diário chega sozinho às 8h, com duas frases de análise escritas pelo Gemini. O painel privado mostra o histórico por aparelho e tem a aba “Pergunte à IA”. " +
    "Na página Sobre, a cena pública do M.A.X. mostra ao vivo duas das três tarefas com dado real (risco de frete e contagem de visitas) e uma ainda de exemplo (vazamentos), " +
    "e nenhuma delas expõe visitante real ou dado de terceiro.",
  technologies: ["Gemini API", "Groq API", "Function calling", "React", "TypeScript", "Vercel Functions", "Cron", "Supabase", "PostgreSQL", "Telegram Bot API", "Tailwind CSS"],
} as unknown as Project;

/** Catálogo completo: M.A.X. primeiro, depois os projetos já existentes (sem duplicar o slug). */
export const catalog: Project[] = [espianProject, ...allProjects.filter((p) => p.slug !== ESPIAN_SLUG)];