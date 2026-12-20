// src/data/espian-project.ts — entradas do M.A.X. e do EspIAn no catálogo de projetos
// O M.A.X. é o assistente pessoal de IA do Weliton (página própria em /max).
// O EspIAn é o monitor de visitas que deu origem a uma das habilidades dele e continua como projeto.
// `catalog` = M.A.X. + EspIAn + todos os projetos de `src/data/projects.ts`.

import { allProjects, type Project } from "@/data/projects";
import { MAX_HERO } from "@/components/max-holograma/assets";
import { TEXTO_DADOS_ARTIFICIAIS } from "@/components/legal/AvisoConfidencialidade";

export const ESPIAN_SLUG = "espian";
export const MAX_SLUG = "max";

/** M.A.X.: aparece no catálogo, mas o card abre a página dedicada (rota /projetos/max = /max). */
export const maxProject: Project = {
  slug: MAX_SLUG,
  title: "M.A.X.: Meu Assistente Pessoal de IA",
  client: "Projeto próprio",
  location: "Picos, PI",
  year: "2026",
  services: "Assistente de IA",
  category: "ai",
  deviceType: "desktop",
  image: MAX_HERO.poster.d,
  description:
    "M.A.X. é o meu avatar e o meu assistente de inteligência artificial. Ele nasceu da união de três projetos: " +
    "o EspIAn (monitor de visitas), a checagem de vazamento de credenciais e o painel do FreteAI.",
  challenge: "",
  solution: "",
  technologies: [],
};

export const espianProject: Project = {
  slug: ESPIAN_SLUG,
  title: "EspIAn: Monitor de Visitas com IA",
  client: "Projeto próprio",
  location: "Picos, PI",
  year: "2026",
  services: "IA, Automação & Painel",
  repoUrl: "https://github.com/jwelitonlima/WelitonDev",
  category: "data",
  deviceType: "desktop",
  image: "",
  description:
    "EspIAn é o sistema que eu construí para saber, de verdade, quem visita o meu portfólio. " +
    "Cada visita vira um relatório único no Telegram e fica registrada em um painel privado, " +
    "com reconhecimento de aparelhos que voltam, linha do tempo de ações e gráficos de visitas. Todo dia de manhã, um resumo automático compara o dia anterior com o que veio antes. " +
    "Um agente de IA (Gemini) dentro do painel responde, em português, perguntas sobre as visitas. " +
    "Roda em infraestrutura própria e fica no ar o tempo todo, sem depender de plano de teste de nenhuma ferramenta. " +
    "Hoje o EspIAn faz parte do M.A.X., o meu assistente pessoal de IA: é dele a habilidade de acompanhar as visitas.",
  challenge:
    "Ferramentas prontas de métricas mostram números agregados, mas não respondem perguntas práticas: esse aparelho já esteve aqui antes? " +
    "Quem abriu a demonstração de um projeto? Ao mesmo tempo, o portfólio é público, então o painel real precisa ficar trancado " +
    "e a vitrine do projeto não pode expor dados de ninguém.",
  solution:
    "Um rastreador leve no front-end envia os eventos para uma função serverless na Vercel, que grava no Supabase (PostgreSQL com segurança por linha) " +
    "e avisa pelo Telegram em tempo real. O reconhecimento de aparelhos combina cookie assinado, identificação do navegador e rede, " +
    "guardando o IP apenas como hash. O painel usa login do Supabase Auth; a demonstração desta página roda o mesmo painel com dados 100% fictícios. " +
    "O agente de visitas usa function calling: o Gemini escolhe entre cinco ferramentas fixas e só de leitura, e os números são calculados em código, nunca pelo modelo. " +
    "Textos vindos de visitantes são tratados como dados (higienizados e nunca como instruções), o resumo diário descarta qualquer número da IA que não esteja nos dados, " +
    "e nada de IP, aparelho ou apelido vai ao modelo.",
  result:
    "Está no ar recebendo as visitas reais deste portfólio: cada visita gera um único relatório no Telegram, editado no mesmo balão, " +
    "e o resumo diário chega sozinho às 8h, com duas frases de análise escritas pelo Gemini. O painel privado mostra o histórico por aparelho e tem a aba de perguntas à IA. " +
    "O projeto evoluiu e foi unificado ao M.A.X., que hoje reúne esta e outras habilidades em um assistente só.",
  disclaimer: `${TEXTO_DADOS_ARTIFICIAIS}.`,
  technologies: ["Gemini API", "Function calling", "React", "TypeScript", "Vercel Functions", "Cron", "Supabase", "PostgreSQL", "Telegram Bot API", "Tailwind CSS"],
};

/** Catálogo completo: M.A.X. primeiro, depois o EspIAn e os projetos já existentes (sem duplicar slug). */
export const catalog: Project[] = [
  maxProject,
  espianProject,
  ...allProjects.filter((p) => p.slug !== ESPIAN_SLUG && p.slug !== MAX_SLUG),
];
