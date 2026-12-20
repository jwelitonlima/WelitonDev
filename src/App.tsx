import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { PageTransitionProvider } from "@/components/PageTransition";
import Header from "@/components/Header";
import BackToTop from "@/components/BackToTop";
import CookieBanner from "@/components/legal/CookieBanner";
import Preloader from "@/components/Preloader";
import { lazy, Suspense, useEffect } from "react";

const Index = lazy(() => import("./pages/Index"));
const Work = lazy(() => import("./pages/Work"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const Max = lazy(() => import("./pages/Max")); // página dedicada do M.A.X.
const NotFound = lazy(() => import("./pages/NotFound"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Cookies = lazy(() => import("./pages/Cookies"));
const Terms = lazy(() => import("./pages/Terms"));
const FreightDashboard = lazy(() => import("./pages/FreightDashboard"));
const FreightTracking = lazy(() => import("./pages/FreightTracking"));
const FreightDetailPage = lazy(() => import("./pages/FreightDetailPage"));
const FreightSettings = lazy(() => import("./pages/FreightSettings"));
const Admin = lazy(() => import("./pages/Admin")); // M.A.X. 🕵️ — painel
const Briefing = lazy(() => import("./pages/Briefing")); // briefing de clientes (link enviado pelo Weliton)
const AdminBriefing = lazy(() => import("./pages/AdminBriefing")); // respostas do briefing (login)
const AdminMax = lazy(() => import("./pages/AdminMax")); // habilidades do M.A.X. (login)
const InteraMedApp = lazy(() => import("./features/interamed/pages/InteraMedApp")); // app do InteraMed

const queryClient = new QueryClient();
const freightRoutes = ["/dashboard", "/rastreamento", "/configuracoes"];

const PageLoader = () => (
  <div className="min-h-[100svh] flex items-center justify-center bg-background">
    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
  </div>
);

const AppContent = () => {
  const location = useLocation();
  const isFreightApp = freightRoutes.some((r) => location.pathname.startsWith(r)) || location.pathname.startsWith("/frete/");
  const isAdmin = location.pathname.startsWith("/admin");
  const isInteraMedApp = location.pathname.startsWith("/projetos/interamed/app");
  const isBriefing = location.pathname.startsWith("/briefing");
  const hideChrome = isFreightApp || isAdmin || isInteraMedApp || isBriefing;

  // Só a página do M.A.X. usa a identidade escura dele. O resto do site segue claro.
  const isMax = ["/max", "/projetos/max", "/project/max"].includes(location.pathname.replace(/\/+$/, ""));
  useEffect(() => {
    document.documentElement.classList.toggle("tema-max", isMax);
  }, [isMax]);

  return (
    <PageTransitionProvider>
      {/* Abertura com a marca: só no site público, uma vez por visita */}
      {!hideChrome && <Preloader />}
      {/* O Suspense engloba o Header e as Rotas para evitar tela branca no refresh */}
      <Suspense fallback={<PageLoader />}>
        {!hideChrome && <Header />}
        {!hideChrome && <BackToTop />}
        {!isAdmin && !isBriefing && <CookieBanner />}

        <Routes>
          <Route path="/" element={<Index />} />

          {/* Rotas traduzidas */}
          <Route path="/projetos" element={<Work />} />
          {/* M.A.X.: página dedicada (o card do catálogo aponta para /projetos/max) */}
          <Route path="/max" element={<Max />} />
          <Route path="/projetos/max" element={<Max />} />
          <Route path="/project/max" element={<Max />} />
          <Route path="/projetos/:slug" element={<ProjectDetail />} />
          {/* App do InteraMed dentro do portfólio (a página do projeto abre isto num quadro de celular) */}
          <Route path="/projetos/interamed/app/*" element={<InteraMedApp />} />
          <Route path="/sobre" element={<About />} />
          <Route path="/contato" element={<Contact />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="/cookies" element={<Cookies />} />
          <Route path="/termos" element={<Terms />} />

          {/* Rotas antigas mantidas por compatibilidade */}
          <Route path="/work" element={<Work />} />
          <Route path="/project/:slug" element={<ProjectDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />

          {/* Rotas do FreteAI */}
          <Route path="/dashboard" element={<FreightDashboard />} />
          <Route path="/rastreamento" element={<FreightTracking />} />
          <Route path="/frete/:id" element={<FreightDetailPage />} />
          <Route path="/configuracoes" element={<FreightSettings />} />

          {/* Painel do M.A.X. (login obrigatório; fora do menu e do rastreamento) */}
          <Route path="/admin" element={<Admin />} />

          {/* Briefing de clientes: fora do menu e dos buscadores; respostas em /admin-briefing (login) */}
          <Route path="/briefing" element={<Briefing />} />
          <Route path="/admin-briefing" element={<AdminBriefing />} />
          <Route path="/admin-max" element={<AdminMax />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </PageTransitionProvider>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
