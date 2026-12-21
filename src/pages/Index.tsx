import { TituloProjeto } from "@/components/TituloProjeto";
import { useCallback, useEffect, useRef, useState } from "react";
import TransitionLink from "@/components/TransitionLink";
import { motion, AnimatePresence } from "framer-motion";
import { MaxHologramaHero } from "@/components/max-holograma/MaxHologramaHero";
import { MAX_HERO } from "@/components/max-holograma/assets";
import WavyDivider from "@/components/WavyDivider";
import Footer from "@/components/Footer";
import { inCategory } from "@/data/projects";
import { catalog, ESPIAN_SLUG, MAX_SLUG } from "@/data/espian-project";
import { MaxCardPreview } from "@/components/max-holograma/MaxCardPreview";
import { ProjectMockup } from "@/components/ProjectMockup";
import { EspianCardPreview } from "@/components/espian/EspianCardPreview";
import { ViewToggle, ProjectList, type ViewMode } from "@/components/ProjectViews";

type Filter = "all" | "development" | "data" | "ai";

const greetings = ["Hello", "Hola", "Bonjour", "Olá", "やあ"];
// o vídeo do Hero tem 7,5 s (180 quadros a 24 fps) e passa as 5 saudações em sequência, 1,5 s cada;
// o texto acompanha o tempo real do vídeo. Se o vídeo não reportar tempo (autoplay barrado, saveData,
// sem WebGL), um relógio de reserva com o mesmo ritmo mantém a troca.
const SEGUNDOS_POR_SAUDACAO = 1.5;
const SEGUNDOS_DO_LOOP = SEGUNDOS_POR_SAUDACAO * greetings.length;
const ease = [0.16, 1, 0.3, 1] as const;

const Home = () => {
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<ViewMode>("grid");

  // `catalog` = M.A.X. + EspIAn + seus projetos (src/data/espian-project.ts)
  const filtered = filter === "all" ? catalog : catalog.filter((p) => inCategory(p, filter));
  const devCount = catalog.filter((p) => inCategory(p, "development")).length;
  const dataCount = catalog.filter((p) => inCategory(p, "data")).length;
  const aiCount = catalog.filter((p) => inCategory(p, "ai")).length;

  // chamado a cada quadro novo do vídeo do Hero: o texto segue o instante real da fala.
  const ultimoTempoVideo = useRef(performance.now()); // o vídeo leva ~1 s pra começar: conta desde a montagem
  const aoAvancarVideoHero = useCallback((segundos: number) => {
    ultimoTempoVideo.current = performance.now();
    const i = Math.min(greetings.length - 1, Math.floor((segundos % SEGUNDOS_DO_LOOP) / SEGUNDOS_POR_SAUDACAO));
    setGreetingIndex((atual) => (atual === i ? atual : i));
  }, []);

  // relógio de reserva: só age quando o vídeo está mudo (sem tempo novo há > 2,5 s: autoplay barrado, saveData, sem WebGL)
  useEffect(() => {
    const inicio = performance.now();
    const t = window.setInterval(() => {
      const agora = performance.now();
      if (agora - ultimoTempoVideo.current < 2500) return;
      const s = ((agora - inicio) / 1000) % SEGUNDOS_DO_LOOP;
      const i = Math.floor(s / SEGUNDOS_POR_SAUDACAO);
      setGreetingIndex((atual) => (atual === i ? atual : i));
    }, 200);
    return () => window.clearInterval(t);
  }, []);

  return (
    <main>
      {/* Hero. Uma única instância do M.A.X.:
          - mobile (< lg): absoluto no topo, ATRÁS da saudação (que sobrepõe a parte de baixo do tronco);
          - desktop (lg+): 2ª coluna do grid, à direita do texto, proporcional à tela. */}
      <section className="min-h-[100svh] relative flex flex-col justify-start lg:justify-center section-light overflow-hidden">
        <div className="container-wide w-full grid lg:grid-cols-2 gap-8 lg:gap-12 items-end lg:items-center lg:relative pt-[calc(72px+min(90vw,28rem)*0.544)] lg:pt-24 pb-12 lg:pb-16">
          {/* M.A.X. flutuando, sem moldura nem fundo quadrado */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.1, ease }}
            className="absolute inset-x-0 top-[72px] z-0 flex justify-center pointer-events-none lg:static lg:inset-auto lg:top-auto lg:col-start-2 lg:row-start-1 lg:justify-self-center lg:w-[min(clamp(30rem,40vw,46rem),74vh)]"
          >
            <MaxHologramaHero className="aspect-[5/4] w-[90%] max-w-md lg:w-full lg:max-w-none" fontes={MAX_HERO} onVideoTime={aoAvancarVideoHero} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease }}
            className="relative z-10 lg:col-start-1 lg:row-start-1 flex flex-col items-center text-center lg:items-start lg:text-left"
          >
            {/* mobile: névoa suave do fundo sob o texto (sem caixa nem faixa: some em cima e nas laterais), garante leitura sobre o tronco */}
            <div
              aria-hidden="true"
              className="absolute -inset-x-6 -top-10 -bottom-12 -z-10 pointer-events-none lg:hidden bg-background/85"
              style={{ WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 38%)", maskImage: "linear-gradient(to bottom, transparent 0, #000 38%)" }}
            />
            <div className="mb-4 lg:mb-6 relative self-stretch text-center lg:text-left text-4xl sm:text-5xl md:text-7xl lg:text-8xl leading-[1.05]" style={{ minHeight: "1.05em" }} aria-live="off">
              <AnimatePresence mode="wait">
                <motion.span
                  key={greetingIndex}
                  data-testid="saudacao"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.28, ease }}
                  className="block text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-semibold tracking-[-0.035em] leading-[1.05] text-foreground"
                >
                  {greetings[greetingIndex]}
                </motion.span>
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-3 mb-5">
              <span className="px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs sm:text-sm font-semibold tracking-wide">
                AI Builder
              </span>
              <span className="px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-foreground/5 text-foreground/80 border border-border text-xs sm:text-sm font-medium">
                Full-Stack Dev
              </span>
              <span className="px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-foreground/5 text-foreground/80 border border-border text-xs sm:text-sm font-medium">
                Data Analyst
              </span>
            </div>

            <p className="text-base sm:text-lg text-muted-foreground max-w-md mb-6 leading-relaxed">
              Automatizo tarefas que consomem o tempo do seu time, como triagem, atendimento e relatório, com agentes de IA, sites e painéis.</p>

            <TransitionLink
              to="/sobre"
              className="btn-primary-circle w-24 h-24 sm:w-28 sm:h-28 text-xs sm:text-sm font-semibold"
            >
              Sobre mim
            </TransitionLink>
          </motion.div>
        </div>
      </section>

      <section className="section-light py-16 sm:py-20 md:py-28">
        <div className="container-wide">
          <motion.div
            initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] text-foreground leading-[1.25] text-balance mb-6">
              Cada hora presa em tarefa repetitiva é hora que não vira venda nem atendimento. Abaixo, projetos que desenvolvi: do app clínico ao catálogo que fecha pedido sozinho pelo WhatsApp.</p>
            <TransitionLink to="/sobre" className="text-sm link-underline text-foreground font-medium inline-flex items-center gap-2">
              Sobre mim →
            </TransitionLink>
          </motion.div>
        </div>
      </section>

      {/* Recent Work */}
      <section className="section-light py-16 sm:py-20 md:py-28">
        <div className="container-wide">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
            <div>
              <p className="text-xs sm:text-sm uppercase tracking-widest text-muted-foreground mb-2">Portfólio</p>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-foreground">Trabalhos Recentes</h2>
            </div>
            
            <ViewToggle value={view} onChange={setView} />
          </div>

          {/* Filtros */}
          <div className="flex flex-wrap gap-2 mb-10">
            {([["all", "Todos"], ["development", `Dev (${devCount})`], ["data", `Dados (${dataCount})`], ["ai", `AI (${aiCount})`]] as const).map(
              ([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`text-sm font-medium transition-all duration-300 rounded-full px-4 py-1.5 ${
                    filter === key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {label}
                </button>
              )
            )}
          </div>

          {/* Grade ou lista */}
          {view === "list" ? (
            <ProjectList projects={filtered} />
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-10">
            {filtered.map((project, i) => (
              <TransitionLink key={project.slug} to={`/projetos/${project.slug}`} className="group block">
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.6, ease }}
                  className="flex flex-col h-full"
                >
                  {/* Moldura do Card */}
                  <div className="project-frame relative overflow-hidden p-4 sm:p-8 flex items-center justify-center aspect-[4/3] mb-5">
                    
                    {/* Tag Demo Live */}
                    {(project.demoUrl || project.slug === ESPIAN_SLUG) && (
                      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 glass rounded-full border border-border/70 shadow-sm text-xs font-medium text-foreground">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Demo Live
                      </div>
                    )}

                    <div className="w-full h-full flex items-center justify-center">
                       {project.slug === MAX_SLUG ? (
                         <MaxCardPreview />
                       ) : project.slug === ESPIAN_SLUG ? (
                         <EspianCardPreview />
                       ) : (
                         <ProjectMockup project={project} isDetail={false} />
                       )}
                    </div>
                  </div>

                  {/* Informações */}
                  <div className="flex flex-col gap-2 px-1">
                    <div className="flex justify-between items-start gap-4">
                      <h3 className="font-semibold tracking-tight text-lg sm:text-xl text-foreground leading-tight group-hover:text-primary transition-colors">
                        <TituloProjeto titulo={project.title} />
                      </h3>
                      {project.services && (
                        <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-secondary text-muted-foreground text-[10px] font-medium whitespace-nowrap">
                          {project.services}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground leading-snug">
                      {project.client} · {project.location}
                    </p>
                  </div>
                </motion.div>
              </TransitionLink>
            ))}
          </div>
          )}
        </div>
      </section>

      <WavyDivider direction="light-to-dark" />
      <Footer variant="dark" />
    </main>
  );
};

export default Home;