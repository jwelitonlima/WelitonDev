// src/pages/Max.tsx — página dedicada do M.A.X., o assistente pessoal de IA do Weliton (rotas /max e /projetos/max)
import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  BellRing,
  BrainCircuit,
  CalendarCheck,
  CalendarClock,
  Eye,
  Fingerprint,
  Lock,
  MessagesSquare,
  Mic,
  ScanFace,
  ShieldCheck,
  Truck,
  Workflow,
  Zap,
  Database,
  type LucideIcon,
} from "lucide-react";
import heroPortrait1 from "@/assets/optimized/hero-memoji.webp";
import heroPortrait2 from "@/assets/optimized/hero-memoji-2.webp";
import heroPortrait3 from "@/assets/optimized/hero-memoji-3.webp";
import heroPortrait4 from "@/assets/optimized/hero-memoji-4.webp";
import TransitionLink from "@/components/TransitionLink";
import WavyDivider from "@/components/WavyDivider";
import Footer from "@/components/Footer";
import { MaxHologramaHero } from "@/components/max-holograma/MaxHologramaHero";
import { CenaMaxTrabalhando } from "@/components/max-holograma/CenaMaxTrabalhando";
import { MAX_HERO } from "@/components/max-holograma/assets";

const ease = [0.16, 1, 0.3, 1] as const;

// Mesmo avatar do Hero e da página Sobre
const posesMax = { neutro: heroPortrait1, positivo: heroPortrait2, aceno: heroPortrait3, pensando: heroPortrait4 };

interface Item {
  icone: LucideIcon;
  titulo: string;
  texto: string;
}

/** Os três projetos que foram unificados no M.A.X. */
const ORIGENS: (Item & { link?: { para: string; rotulo: string } })[] = [
  {
    icone: Eye,
    titulo: "EspIAn",
    texto: "O monitor de visitas do portfólio. Virou os olhos do M.A.X.: ele sabe quem chegou, de onde veio e o que abriu.",
    link: { para: "/projetos/espian", rotulo: "Ver o projeto EspIAn" },
  },
  {
    icone: ShieldCheck,
    titulo: "Guarda de credenciais",
    texto: "A checagem de vazamento das minhas credenciais. Virou o lado vigilante do M.A.X., que cuida da minha segurança digital.",
  },
  {
    icone: Truck,
    titulo: "Painel do FreteAI",
    texto: "O agente que lê a operação de fretes. Virou a capacidade do M.A.X. de analisar dados e apontar o que precisa de atenção.",
    link: { para: "/projetos/frete-ai", rotulo: "Ver o projeto FreteAI" },
  },
];

/** O que ele faz hoje */
const HOJE: Item[] = [
  {
    icone: BellRing,
    titulo: "Avisa na hora",
    texto: "Registra cada visita ao portfólio e me manda um relatório único no Telegram, atualizado enquanto a pessoa navega.",
  },
  {
    icone: CalendarClock,
    titulo: "Resume o dia",
    texto: "Toda manhã, às 8h, entrega um resumo que compara o dia anterior com os dias que vieram antes.",
  },
  {
    icone: MessagesSquare,
    titulo: "Responde em português",
    texto: "Eu pergunto e ele consulta os dados com ferramentas de leitura. Os números saem do código, nunca do palpite do modelo.",
  },
  {
    icone: Truck,
    titulo: "Analisa a operação",
    texto: "Lê os fretes, aponta quais têm risco de atraso e sugere a ação, com o diagnóstico em formato que outro sistema consegue ler.",
  },
  {
    icone: Fingerprint,
    titulo: "Reconhece quem volta",
    texto: "Identifica aparelhos que já estiveram aqui e monta a linha do tempo de cada visita, sem guardar o IP puro.",
  },
  {
    icone: ScanFace,
    titulo: "Tem rosto e presença",
    texto: "Aparece como holograma no portfólio, cumprimenta em cinco idiomas e mostra o próprio trabalho ao vivo.",
  },
];

/** Próximas habilidades */
const A_SEGUIR: Item[] = [
  {
    icone: ShieldCheck,
    titulo: "Guarda de credenciais completa",
    texto: "Conferir sozinho se alguma credencial minha apareceu em vazamento e me alertar antes que vire problema.",
  },
  {
    icone: Mic,
    titulo: "Conversa por voz",
    texto: "Falar com o M.A.X. e ouvir a resposta, sem precisar de tela.",
  },
  {
    icone: Workflow,
    titulo: "Execução sob comando",
    texto: "Receber um pedido e cumprir a tarefa inteira: abrir, preencher, enviar e confirmar.",
  },
  {
    icone: BrainCircuit,
    titulo: "Memória de longo prazo",
    texto: "Lembrar do contexto dos meus projetos e das minhas preferências entre uma conversa e outra.",
  },
  {
    icone: CalendarCheck,
    titulo: "Rotina do dia a dia",
    texto: "Cuidar de agenda, lembretes e mensagens, e me entregar só o que precisa de decisão.",
  },
];

/** Como ele trabalha */
const PRINCIPIOS: Item[] = [
  {
    icone: Zap,
    titulo: "Autônomo por padrão",
    texto: "Ele não espera eu pedir. Monitora, analisa e me avisa sozinho, o dia inteiro.",
  },
  {
    icone: Database,
    titulo: "Dado antes de opinião",
    texto: "Os números são calculados em código. A IA interpreta, resume e escreve, mas não inventa valor.",
  },
  {
    icone: Lock,
    titulo: "Pessoal e privado",
    texto: "É um assistente pessoal. O código e os dados não são públicos, e nada de quem visita é exposto.",
  },
];

const surgir = {
  initial: { opacity: 0, y: 30, filter: "blur(8px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true },
} as const;

const Rotulo = ({ children }: { children: string }) => (
  <p className="text-xs sm:text-sm uppercase tracking-widest text-muted-foreground mb-4">{children}</p>
);

const Cartao = ({ item, i }: { item: Item; i: number }) => (
  <motion.div {...surgir} transition={{ duration: 0.7, delay: i * 0.08, ease }} className="bg-background p-6 sm:p-8 md:p-10">
    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-4 sm:mb-5">
      <item.icone className="w-5 h-5 text-primary" aria-hidden="true" />
    </div>
    <h3 className="text-lg sm:text-xl font-bold text-foreground mb-2 sm:mb-3">{item.titulo}</h3>
    <p className="text-sm text-muted-foreground leading-relaxed">{item.texto}</p>
  </motion.div>
);

const MaxPage = () => {
  useEffect(() => {
    const anterior = document.title;
    document.title = "M.A.X. | Assistente pessoal de IA do Weliton";
    return () => { document.title = anterior; };
  }, []);

  return (
    <main>
      <section className="section-light pt-28 sm:pt-32 pb-16 sm:pb-20 overflow-x-clip">
        <div className="container-wide">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease }}>
            <TransitionLink
              to="/projetos"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8 sm:mb-12"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar aos trabalhos
            </TransitionLink>
          </motion.div>

          {/* Abertura: nome, papel e o avatar */}
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center mb-16 sm:mb-24">
            <motion.div
              initial={{ opacity: 0, y: 40, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.8, ease }}
            >
              <Rotulo>Assistente pessoal de IA</Rotulo>
              <h1 className="text-6xl sm:text-7xl md:text-8xl font-semibold tracking-[-0.035em] leading-[1.02] text-foreground mb-3">
                M.A.X.
              </h1>
              <p className="text-lg sm:text-xl font-medium text-primary mb-6">Matriz de Automação e Execução</p>
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-xl mb-6">
                O M.A.X. é o meu avatar e o meu assistente de inteligência artificial. Ele acompanha o que acontece nos meus
                projetos, analisa os dados e age sozinho: avisa, resume e responde, a qualquer hora.
              </p>
              <ul className="flex flex-wrap gap-2 mb-8" aria-label="Resumo do M.A.X.">
                {["No ar 24 horas", "Fala português", "Código fechado"].map((t) => (
                  <li key={t} className="px-4 py-2 rounded-full bg-secondary text-foreground text-sm font-medium">{t}</li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <a
                  href="#em-acao"
                  className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold transition-transform duration-300 hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  Ver o M.A.X. em ação
                </a>
                <TransitionLink to="/contato" className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground link-underline">
                  Falar com o Weliton <ArrowUpRight className="h-4 w-4" />
                </TransitionLink>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96, filter: "blur(10px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              transition={{ duration: 1, delay: 0.15, ease }}
              className="flex justify-center lg:justify-end"
            >
              <div role="img" aria-label="Holograma do M.A.X., o avatar do Weliton, em tons de azul" className="w-full max-w-xl">
                <MaxHologramaHero className="aspect-[5/4] w-full" fontes={MAX_HERO} />
              </div>
            </motion.div>
          </div>

          {/* Origem: três projetos, um assistente */}
          <div className="mb-16 sm:mb-24">
            <motion.div {...surgir} transition={{ duration: 0.7, ease }} className="max-w-3xl mb-8 sm:mb-10">
              <Rotulo>De onde ele veio</Rotulo>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-foreground mb-4">
                Três projetos viraram um assistente.
              </h2>
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                Cada projeto me ensinou uma habilidade. Em vez de manter três sistemas separados, unifiquei tudo: hoje as
                três respondem por um nome só.
              </p>
            </motion.div>
            <div className="grid md:grid-cols-3 gap-px bg-border rounded-xl overflow-hidden">
              {ORIGENS.map((o, i) => (
                <motion.div key={o.titulo} {...surgir} transition={{ duration: 0.7, delay: i * 0.1, ease }} className="bg-background p-6 sm:p-8 md:p-10 flex flex-col">
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-4 sm:mb-5">
                    <o.icone className="w-5 h-5 text-primary" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-foreground mb-2 sm:mb-3">{o.titulo}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-5">{o.texto}</p>
                  {o.link && (
                    <TransitionLink to={o.link.para} className="mt-auto inline-flex w-fit items-center gap-1.5 text-sm font-medium text-foreground link-underline">
                      {o.link.rotulo} <ArrowUpRight className="h-4 w-4" />
                    </TransitionLink>
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Em ação: a cena ao vivo */}
          <div id="em-acao" className="mb-16 sm:mb-24 scroll-mt-28">
            <motion.div {...surgir} transition={{ duration: 0.7, ease }} className="max-w-3xl mb-8 sm:mb-10">
              <Rotulo>Em ação</Rotulo>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-foreground mb-4">
                Ele pergunta, consulta e responde.
              </h2>
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                Na cena abaixo o M.A.X. resolve três tarefas, uma de cada vez: risco nos fretes, visitas do portfólio e
                segurança das credenciais.
              </p>
            </motion.div>
            <motion.div {...surgir} transition={{ duration: 0.9, ease }} className="flex justify-center">
              <CenaMaxTrabalhando className="w-full max-w-6xl" poses={posesMax} />
            </motion.div>
          </div>

          {/* O que ele faz hoje */}
          <div className="mb-16 sm:mb-24">
            <motion.div {...surgir} transition={{ duration: 0.7, ease }} className="max-w-3xl mb-8 sm:mb-10">
              <Rotulo>O que ele faz hoje</Rotulo>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-foreground">
                Trabalha enquanto eu faço outra coisa.
              </h2>
            </motion.div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border rounded-xl overflow-hidden">
              {HOJE.map((item, i) => <Cartao key={item.titulo} item={item} i={i} />)}
            </div>
          </div>

          {/* Próximas habilidades */}
          <div className="mb-16 sm:mb-24">
            <motion.div {...surgir} transition={{ duration: 0.7, ease }} className="max-w-3xl mb-8 sm:mb-10">
              <Rotulo>O que vem a seguir</Rotulo>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-foreground mb-4">
                Cada vez mais perto de um Jarvis.
              </h2>
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                O M.A.X. cresce por habilidades. Estas são as próximas que ele vai assumir.
              </p>
            </motion.div>
            <ol className="border-t border-border">
              {A_SEGUIR.map((item, i) => (
                <motion.li key={item.titulo} {...surgir} transition={{ duration: 0.6, delay: i * 0.06, ease }} className="border-b border-border">
                  <div className="grid grid-cols-[auto_1fr] sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.4fr)] items-start sm:items-center gap-x-4 sm:gap-x-8 gap-y-2 py-6 sm:py-8">
                    <span className="w-6 sm:w-10 text-xs sm:text-sm tabular-nums text-muted-foreground pt-1 sm:pt-0">{String(i + 1).padStart(2, "0")}</span>
                    <h3 className="flex items-center gap-3 text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-foreground">
                      <item.icone className="hidden sm:block w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                      {item.titulo}
                    </h3>
                    <p className="col-start-2 sm:col-start-3 text-sm sm:text-base text-muted-foreground leading-relaxed">{item.texto}</p>
                  </div>
                </motion.li>
              ))}
            </ol>
          </div>

          {/* Como ele trabalha */}
          <div>
            <motion.div {...surgir} transition={{ duration: 0.7, ease }} className="max-w-3xl mb-8 sm:mb-10">
              <Rotulo>Como ele trabalha</Rotulo>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-foreground">
                Três regras que não mudam.
              </h2>
            </motion.div>
            <div className="grid md:grid-cols-3 gap-px bg-border rounded-xl overflow-hidden">
              {PRINCIPIOS.map((item, i) => <Cartao key={item.titulo} item={item} i={i} />)}
            </div>
          </div>
        </div>
      </section>

      <WavyDivider direction="light-to-dark" />
      <Footer variant="dark" />
    </main>
  );
};

export default MaxPage;
