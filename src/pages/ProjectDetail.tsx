import { lazy, Suspense, useCallback, useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import TransitionLink from "@/components/TransitionLink";
import WavyDivider from "@/components/WavyDivider";
import Footer from "@/components/Footer";
import { catalog as allProjects, ESPIAN_SLUG } from "@/data/espian-project";
import { SlideToUnlock } from "@/components/SlideToUnlock";
import { ProjectMockup } from "@/components/ProjectMockup";
import { DemoModal } from "@/components/DemoModal";

// A demonstração do EspIAn é pesada (painel completo): só é baixada quando a página do projeto abre
const EspianDemo = lazy(() => import("@/components/espian/EspianDemo"));

const ease = [0.16, 1, 0.3, 1] as const;

const ProjectDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const project = allProjects.find((p) => p.slug === slug);
  // Demo embutida (app dentro do portfólio): aberta/fechada e um contador para destravar o slider ao fechar
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoCloses, setDemoCloses] = useState(0);
  const closeDemo = useCallback(() => {
    setDemoOpen(false);
    setDemoCloses((n) => n + 1);
  }, []);

  if (!project) {
    return (
      <main className="section-light min-h-[100svh] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground mb-4">Projeto não encontrado</h1>
          <TransitionLink to="/projetos" className="text-sm link-underline text-foreground font-medium">
            ← Voltar aos trabalhos
          </TransitionLink>
        </div>
      </main>
    );
  }

  return (
    <main>
      <section className="section-light pt-28 sm:pt-32 pb-16 sm:pb-20">
        <div className="container-wide">
          {/* Botão de Voltar */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease }}
          >
            <TransitionLink
              to="/projetos"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8 sm:mb-12"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar aos trabalhos
            </TransitionLink>
          </motion.div>

          {/* Header do Projeto */}
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6 lg:gap-10 mb-10 sm:mb-16">
            <motion.h1
              initial={{ opacity: 0, y: 40, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.8, ease }}
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-semibold text-foreground leading-[1.1] max-w-4xl"
            >
              {project.title}
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.6, delay: 0.15, ease }}
              className="flex flex-col gap-6 shrink-0 w-full xl:w-auto mt-4 xl:mt-0"
            >
              {/* Informações Laterais */}
              <div className="flex flex-col sm:flex-row gap-x-8 gap-y-4 text-sm">
                <div className="w-full sm:w-auto">
                  <p className="text-muted-foreground text-xs uppercase tracking-widest mb-1">Cliente / Origem</p>
                  <p className="text-foreground font-medium sm:whitespace-nowrap">{project.client}</p>
                </div>
                <div className="flex gap-8">
                  <div>
                    <p className="text-muted-foreground text-xs uppercase tracking-widest mb-1">Local</p>
                    <p className="text-foreground font-medium">{project.location}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs uppercase tracking-widest mb-1">Ano</p>
                    <p className="text-foreground font-medium">{project.year}</p>
                  </div>
                </div>
              </div>

              {/* Slider abaixo das informações */}
              {project.demoUrl && (
                <div className="mt-2 min-h-[56px]">
                  {/* Ao deslizar, a demo abre direto em nova aba (sem janela intermediária) */}
                  <SlideToUnlock
                    key={`slider-${project.slug}-${location.key}`}
                    resetKey={demoCloses}
                    onComplete={() => {
                      // App embutido: abre dentro do portfólio
                      if (project.embedDemo) {
                        setDemoOpen(true);
                        return;
                      }
                      // Demo do próprio site (/dashboard): mantém o vínculo com esta aba, assim a visita continua
                      // sendo UMA só (um relatório único). Site externo: sem vínculo, por segurança.
                      const interno = !!project.demoUrl && project.demoUrl.startsWith("/");
                      window.open(project.demoUrl, "_blank", interno ? undefined : "noopener,noreferrer");
                    }}
                  />
                </div>
              )}

              {project.disclaimer && (
                <p
                  role="note"
                  className="max-w-md rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm leading-relaxed text-foreground"
                >
                  <span className="font-semibold">Aviso: </span>
                  {project.disclaimer}
                </p>
              )}

              {project.embedDemo && project.demoUrl && (
                <a
                  href={project.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-foreground link-underline"
                >
                  Abrir o app em nova aba <ArrowUpRight className="h-4 w-4" />
                </a>
              )}

              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-foreground link-underline"
                >
                  Ver código no GitHub <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
            </motion.div>
          </div>

          {/* HERO SECTION (Visual Premium) */}
          <motion.div
            initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, delay: 0.2, ease }}
            className="mb-16 sm:mb-24 w-full"
          >
            <div className="relative w-full overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-b from-secondary/80 to-secondary/30 p-4 sm:p-8 lg:p-12 flex items-center justify-center shadow-xl border border-border/50">
              <div className="w-full relative z-10 flex justify-center">
                {project.slug === ESPIAN_SLUG ? (
                  <Suspense fallback={<p className="py-24 text-sm text-muted-foreground">Carregando demonstração…</p>}>
                    <EspianDemo />
                  </Suspense>
                ) : (
                  <ProjectMockup project={project} isDetail={true} />
                )}
              </div>
            </div>
          </motion.div>

          {/* Detalhes */}
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 mb-16 sm:mb-24">
            <motion.div
              initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease }}
            >
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Sobre o projeto</p>
              <p className="text-lg sm:text-xl text-foreground leading-relaxed">
                {project.description}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.1, ease }}
            >
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Tecnologias</p>
              <div className="flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="px-4 py-2 rounded-full bg-secondary text-foreground text-sm font-medium"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>

          <div className="grid lg:grid-cols-2 gap-px bg-border rounded-xl overflow-hidden mb-16 sm:mb-24">
            <motion.div
              initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease }}
              className="bg-background p-8 sm:p-12"
            >
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">O Desafio</p>
              <p className="text-base sm:text-lg text-foreground leading-relaxed">
                {project.challenge}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.1, ease }}
              className="bg-background p-8 sm:p-12"
            >
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">A Solução</p>
              <p className="text-base sm:text-lg text-foreground leading-relaxed">
                {project.solution}
              </p>
            </motion.div>

            {project.result && (
              <motion.div
                initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: 0.2, ease }}
                className="bg-background p-8 sm:p-12 lg:col-span-2"
              >
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Resultado</p>
                <p className="text-base sm:text-lg text-primary font-semibold leading-relaxed">
                  {project.result}
                </p>
              </motion.div>
            )}
          </div>

          {/* Próximo Projeto */}
          {(() => {
            const currentIndex = allProjects.findIndex((p) => p.slug === slug);
            const nextProject = allProjects[(currentIndex + 1) % allProjects.length];
            if (allProjects.length <= 1) return null;

            return (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease }}
                className="text-center mt-16"
              >
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Próximo projeto</p>
                <TransitionLink
                  to={`/projetos/${nextProject.slug}`}
                  className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground hover:text-primary transition-colors"
                >
                  {nextProject.title} →
                </TransitionLink>
              </motion.div>
            );
          })()}
        </div>
      </section>

      <WavyDivider direction="light-to-dark" />
      <Footer variant="dark" />

      {project.embedDemo && project.demoUrl && (
        <DemoModal
          isOpen={demoOpen}
          onClose={closeDemo}
          url={project.demoUrl}
          title={project.title.split(" — ")[0]}
          variant={project.deviceType === "mobile" ? "phone" : "wide"}
          disclaimer={project.disclaimer}
        />
      )}
    </main>
  );
};

export default ProjectDetail;