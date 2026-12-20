import projectFreteAI from "@/assets/project-freteai.jpg";
import mockup1 from "@/assets/optimized/interamed-mockup-1.webp";
import mockup2 from "@/assets/optimized/interamed-mockup-2.webp";
import mockup3 from "@/assets/optimized/interamed-mockup-3.webp";
import mockup4 from "@/assets/optimized/interamed-mockup-4.webp";
import interamedVideo from "@/assets/optimized/interamed-video-web.mp4";
import projectDelivery from "@/assets/delivery-dashboard.jpg"; 
import deliveryVideo from "@/assets/optimized/delivery-dashboard-video-web.mp4";
import freteAiVideo from "@/assets/optimized/frete-ai-web.mp4"; 
import projectSiteAdrian from "@/assets/project-site-adrian.jpg";
import projectMaisonCherie from "@/assets/project-maison-cherie.jpg";
import siteAdrianMockup1 from "@/assets/site-adrian-mockup-1.png";
import siteAdrianMockup2 from "@/assets/site-adrian-mockup-2.png";
import maisonCherieMockup1 from "@/assets/maison-cherie-mockup-1.png";
import siteAdrianVideo from "@/assets/optimized/site-adrian-video-web.mp4";
import maisonCherieVideo from "@/assets/optimized/maison-cherie-video-web.mp4";
import projectBarbeiro from "@/assets/eai-barbeiro.jpg";

const projectInteraMed = mockup1;

export interface Project {
  slug: string;
  title: string;
  client: string;
  location: string;
  services: string;
  year: string;
  category: "development" | "design" | "data" | "ai";
  /** Categorias adicionais: o projeto também aparece nesses filtros (ex.: Dados & IA). */
  extraCategories?: Project["category"][];
  image: string;
  description: string;
  challenge: string;
  solution: string;
  technologies: string[];
  result?: string;
  /** Aviso exibido perto do botão de demo (ex.: limites clínicos e de privacidade). */
  disclaimer?: string;
  demoUrl?: string;
  /** true: a demo abre dentro do portfólio (iframe), em vez de uma nova aba. */
  embedDemo?: boolean;
  repoUrl?: string;
  gallery?: string[];
  videoUrl?: string;
  deviceType?: "mobile" | "desktop";
}

/** true se o projeto pertence à categoria (principal ou adicional). */
export const inCategory = (p: Project, c: Project["category"]) =>
  p.category === c || (p.extraCategories?.includes(c) ?? false);

export const allProjects: Project[] = [
  {
    slug: "frete-ai",
    title: "FreteAI: Agente de IA para Monitoramento de Fretes",
    client: "Projeto de Inovação Acadêmica",
    location: "Feira de Santana - Bahia",
    services: "IA, Automação & Full-Stack",
    year: "2025",
    category: "ai",
    image: projectFreteAI,
    description: "Agente em n8n que lê cada frete, chama um LLM (Groq) e avisa o gestor no Telegram antes do atraso virar problema. Dashboard em React mostra o risco e a ação sugerida. Projeto acadêmico, dados públicos do Kaggle, mas roda de ponta a ponta.",
    challenge: "Quem acompanha dezenas de fretes ao mesmo tempo precisa saber quais estão em risco antes de o atraso acontecer. O maior desafio técnico foi a previsibilidade da IA: um modelo solto responde num formato diferente a cada chamada, e o n8n não consegue ler uma resposta que muda.",
    solution: "O fluxo no n8n envia os dados de cada frete a um LLM (Groq) e recebe um diagnóstico de risco. Para o fluxo não quebrar, ajustei o prompt de sistema para exigir um JSON estrito e usei o parâmetro response_format da Groq, assim o n8n faz o parse sempre do mesmo jeito. Quando há risco, o gestor recebe o alerta no Telegram, e o dashboard em React mostra o diagnóstico e a ação sugerida.",
    technologies: ["n8n", "Groq", "JSON estruturado", "Telegram", "Vercel Functions", "React", "TypeScript", "Tailwind CSS", "Recharts"],
    result: "Fluxo completo de ponta a ponta: o n8n analisa, a IA devolve um diagnóstico em JSON válido e o alerta chega ao gestor pelo Telegram. Dados públicos do Kaggle, sem usuários reais. Na demo deste portfólio, o agente roda numa função da Vercel com a mesma Groq e o mesmo JSON estrito, e o nível de risco é definido por regras fixas; o alerta no Telegram fica só no fluxo original, para visitantes não dispararem mensagens.",
    demoUrl: "/dashboard",
    repoUrl: "https://github.com/jwelitonlima/frete-ai-agent",
    videoUrl: freteAiVideo, 
    deviceType: "desktop",
  },
  {
    slug: "interamed",
    title: "InteraMed: Protótipo de Apoio à Checagem de Interações Medicamentosas",
    client: "Co-criação com João Victor Pinheiro Acadêmico de Enfermagem - UFPI",
    location: "Picos, Piauí",
    services: "IA & Full-Stack",
    year: "2026",
    category: "ai",
    image: projectInteraMed, // <-- Usa o mockup1 como capa
    description: "App mobile-first em React que lê a receita com Llama 4 Scout (Groq) e cruza com uma base local curada: a IA nunca decide a gravidade sozinha. Menos tempo checando interação medicamentosa na mão, a partir da dor real de um enfermeiro. MVP acadêmico, ainda sem validação clínica.",
    challenge: "No SUS, a enfermagem lida com prescrições com muitos medicamentos por paciente, e a checagem manual é lenta e sujeita a erro. A dor veio de uma conversa com o João Victor, acadêmico de enfermagem da UFPI em Picos, que unia a vivência clínica dele com a minha experiência em tecnologia e no setor de saúde laboratorial.",
    solution: "Desenvolvi um MVP em React e TanStack Start. O Llama 4 Scout (Groq) faz o OCR da receita, mas, por ser saúde, não deixei o modelo decidir a gravidade: ela vem de regras e de uma base local curada a partir de bulas e literatura, com um dicionário próprio de medicamentos e sinônimos. Quando o par não está na base local, o app estima a gravidade a partir de palavras-chave da bula do OpenFDA (estimativa, não classificação oficial). Aprendi o motivo na prática: o modelo traduzia 'Dipirona' para 'Dipyrone' e devolvia 'Amiodarona' quando minha base só tinha 'Cloridrato de Amiodarona', e o sistema descartava o dado sem avisar o enfermeiro. Resolvi proibindo traduções no prompt e trocando a busca exata por fuzzy matching com dicionário de sinônimos.",
    technologies: ["React", "TanStack Start", "Tailwind CSS", "Groq", "Llama 4 Scout", "Fuzzy matching", "Base local curada", "Dicionário próprio", "OpenFDA (estimativa)"],
    result: "Protótipo acadêmico (MVP em validação), com base local curada de interações, dicionário próprio e motor de regras, feito a partir da dor real relatada por um acadêmico de enfermagem. Ainda não passou por validação clínica.",
    disclaimer: "Protótipo acadêmico, sem validação clínica. Não substitui a avaliação de enfermeiro, farmacêutico ou médico. Use apenas receitas fictícias: as imagens enviadas são processadas por IA de terceiros (Groq).",
    demoUrl: "/projetos/interamed/app",
    embedDemo: true,
    repoUrl: "https://github.com/jwelitonlima/interamed-v-2-0",
    gallery: [mockup1, mockup2, mockup3, mockup4],
    videoUrl: interamedVideo,
    deviceType: "mobile",
  },
  {
    slug: "delivery-insights",
    title: "Dashboard Insights: Análise Logística com IA",
    client: "Data Science & Analytics",
    location: "Brasil (Remoto)",
    services: "Dados & IA",
    year: "2026",
    category: "data",
    extraCategories: ["ai"],
    image: projectDelivery,
    description: "Pipeline em Python e Pandas que trata 50 mil registros públicos de entrega e dashboard em Streamlit/Plotly que já devolve relatório executivo com ação prática, sem precisar de analista lendo planilha pra achar a causa do atraso.",
    challenge: "Achar a causa raiz dos atrasos em milhares de pedidos olhando planilha é lento e subjetivo. A ideia foi automatizar a análise e deixar a conclusão em linguagem que um gestor consegue ler.",
    solution: "Montei o pipeline em Python e Pandas (limpeza, tradução e tratamento dos dados) e um dashboard interativo em Streamlit e Plotly. O botão de relatório envia os resultados a um LLM (Groq API), que cruza os dados, valida as hipóteses e escreve um relatório executivo com ações práticas.",
    technologies: ["Python", "Pandas", "Streamlit", "Plotly", "Groq API", "ETL"],
    result: "Dashboard funcional que transforma dados brutos em um relatório executivo com ações de melhoria em segundos. Feito com dados públicos, como estudo de análise de dados.",
    demoUrl: "https://projeto-delivery-data-gbbnwmrsymsjc8ev2hjudc.streamlit.app/?embed=true",
    repoUrl: "https://github.com/jwelitonlima/projeto-delivery-data",
    videoUrl: deliveryVideo,
    deviceType: "desktop",
  },
  {
    slug: "site-adrian-nutricionista",
    title: "Landing Page Nutricionista: Autoridade Clínica que Converte em Consulta",
    client: "Adrian Martins, nutricionista",
    location: "Brasil (atendimento online e presencial)",
    services: "Design & Desenvolvimento Front-end",
    year: "2026",
    category: "development",
    image: projectSiteAdrian,
    description: "Site em React, Three.js e GSAP pensado pra transmitir autoridade clínica e converter visita em consulta agendada, sem ferir a Resolução do Conselho Federal de Nutricionistas. Conteúdo editável num arquivo só, sem mexer em código.",
    challenge: "Um nutricionista vive de confiança: o site precisava parecer tão cuidado quanto o atendimento dele, sem cair no genérico de 'site de profissional de saúde' nem romper a Resolução do Conselho Federal de Nutricionistas (sem antes/depois, sem promessa de resultado).",
    solution: "Construí uma experiência editorial com Three.js e GSAP: logo animada na abertura, seções com temas de cor próprios (clínica, fitoterapia, método) e tipografia serifada de alto contraste. Toda configuração de marca (cores, textos, WhatsApp, Instagram) fica centralizada em um único arquivo, então trocar conteúdo não exige mexer em código de verdade.",
    technologies: ["React", "TypeScript", "Vite", "Tailwind CSS", "Three.js", "GSAP"],
    result: "Site de página única, responsivo, com abertura animada, seções de atuação clínica/esportiva/fitoterápica e CTA de agendamento, hospedado por fora da conta pessoal do cliente.",
    gallery: [siteAdrianMockup1, siteAdrianMockup2],
    videoUrl: siteAdrianVideo,
    demoUrl: "/demos/adrian/index.html",
    embedDemo: true,
    deviceType: "mobile",
  },
  {
    slug: "maison-cherie",
    title: "Maison Chérie, catálogo interativo de macarons",
    client: "Maison Chérie",
    location: "Brasil",
    services: "Design & Desenvolvimento Front-end",
    year: "2026",
    category: "development",
    image: projectMaisonCherie,
    description: "Catálogo em React com os sabores numa fita em looping e carrinho que monta o pedido pronto pro WhatsApp. Menos gente perguntando preço no direct, mais pedido fechado direto no catálogo.",
    challenge: "Catálogo de delivery costuma virar uma lista de preço sem graça. O objetivo era fazer o cliente folhear os sabores como quem passeia numa vitrine, sem perder a praticidade de montar o pedido rápido pelo celular.",
    solution: "Desenvolvi a vitrine em React, com a fita de sabores em looping contínuo, numa curva em oito desenhada e animada em CSS, que para suavemente no sabor sob o cursor ou toque. O build em esbuild gera um único arquivo HTML autocontido, com imagens e fontes embutidas em base64, sem depender de nada externo para rodar.",
    technologies: ["React", "esbuild", "Build single-file (base64 inline)", "CSS", "Pedido via WhatsApp"],
    result: "Catálogo funcional e autocontido, com vitrine animada, seleção de sabores com preço fixo e um carrinho que monta a mensagem de pedido pronta para o WhatsApp.",
    disclaimer: "Alguns dados deste projeto foram alterados para preservar a confidencialidade do cliente, conforme a LGPD.",
    gallery: [maisonCherieMockup1],
    videoUrl: maisonCherieVideo,
    demoUrl: "/demos/maison-cherie/index.html",
    embedDemo: true,
    deviceType: "desktop",
  },
  {
    slug: "eai-barbeiro",
    title: "e.AI Barbeiro: Agenda Online para Barbearias",
    client: "Produto próprio",
    location: "Picos, Piauí",
    services: "Produto SaaS & Full-Stack",
    year: "2026",
    category: "development",
    image: projectBarbeiro,
    description: "SaaS para barbeiro que está começando: ele manda um link e o cliente marca sozinho, sem baixar app nem criar conta. Agenda, clientes, fidelidade e caixa no celular. Em teste, antes do lançamento.",
    challenge: "Quem está começando na barbearia marca horário no caderno e no WhatsApp, e o telefone toca no meio do corte. O sistema precisava caber no bolso desse barbeiro e atender várias barbearias ao mesmo tempo, sem que uma veja os dados da outra.",
    solution: "Cada registro do Postgres pertence a uma barbearia, e o próprio banco barra o acesso das outras (Row Level Security). O cliente sem login só usa funções controladas, e uma restrição no banco impede dois atendimentos do mesmo barbeiro na mesma hora, mesmo com dois toques simultâneos. Na assinatura por Pix, o servidor decide o valor e confere o aviso do Mercado Pago antes de liberar o mês.",
    technologies: ["React 19", "TanStack Start", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL (RLS)", "Edge Functions", "Pix (Mercado Pago)"],
    result: "Agendamento, painel e assinatura prontos, com 77 verificações automáticas no banco. A cobrança foi testada só com o Mercado Pago simulado, e o app ainda não abriu para clientes. As telas mostram uma barbearia de exemplo.",
    repoUrl: "https://github.com/jwelitonlima/e-ai-barbeiro",
    deviceType: "mobile",
  },
];
