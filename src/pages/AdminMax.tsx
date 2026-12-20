// src/pages/AdminMax.tsx — habilidades do M.A.X. (rota /admin-max), parte do painel unificado.
// Mostra o que o assistente já faz, com atalho para cada área, e o que ainda está em desenvolvimento.
// Usa o mesmo login das outras áreas: sem sessão salva, manda para /admin.

import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarCheck,
  ClipboardList,
  Eye,
  History,
  ListChecks,
  Mic,
  Podcast,
  ShieldCheck,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { MarcaWeliton } from "@/components/MarcaWeliton";
import { PainelMaxNav } from "@/components/PainelMaxNav";

const AUTH_KEY = "espian_admin_auth";
const MSG_EM_DESENVOLVIMENTO = "Função ainda em desenvolvimento";

interface Habilidade {
  icone: LucideIcon;
  nome: string;
  texto: string;
  /** Rota da área que já funciona. Sem rota, a habilidade aparece como em desenvolvimento. */
  para?: string;
  acao?: string;
}

const HABILIDADES: Habilidade[] = [
  { icone: Eye, nome: "Visitas do portfólio", texto: "Aviso de cada visita no Telegram, resumo diário às 8h e perguntas ao agente sobre os números.", para: "/admin", acao: "Abrir visitas" },
  { icone: ClipboardList, nome: "Briefings de clientes", texto: "Recebe o formulário, guarda as respostas e os arquivos e avisa quando chega um novo.", para: "/admin-briefing", acao: "Abrir briefings" },
  { icone: Truck, nome: "Análise de fretes", texto: "Lê a operação, aponta os fretes com risco de atraso e sugere a ação.", para: "/dashboard", acao: "Abrir painel de fretes" },
  { icone: Podcast, nome: "Resumo de podcasts", texto: "Acompanhar os podcasts que eu sigo e mandar o resumo de cada episódio novo." },
  { icone: ShieldCheck, nome: "Guarda de credenciais", texto: "Conferir se alguma credencial minha apareceu em vazamento e avisar antes que vire problema." },
  { icone: Mic, nome: "Conversa por voz", texto: "Falar com o M.A.X. e ouvir a resposta, sem precisar de tela." },
  { icone: ListChecks, nome: "Execução sob comando", texto: "Receber um pedido e cumprir a tarefa inteira: abrir, preencher, enviar e confirmar." },
  { icone: History, nome: "Memória de longo prazo", texto: "Lembrar do contexto dos projetos e das preferências entre uma conversa e outra." },
  { icone: CalendarCheck, nome: "Rotina do dia a dia", texto: "Cuidar de agenda, lembretes e mensagens e entregar só o que precisa de decisão." },
];

function temSessao() {
  try { return !!JSON.parse(localStorage.getItem(AUTH_KEY) || "null")?.access_token; } catch { return false; }
}

export default function AdminMax() {
  const [logado] = useState(temSessao);

  // O painel não deve aparecer em buscadores
  useEffect(() => {
    const prev = document.title;
    document.title = "M.A.X. · habilidades";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { document.title = prev; meta.remove(); };
  }, []);

  if (!logado) return <Navigate to="/admin" replace />;

  const prontas = HABILIDADES.filter((h) => h.para);
  const emObra = HABILIDADES.filter((h) => !h.para);

  return (
    <main className="section-dark min-h-[100svh]">
      <div className="sticky top-0 z-20 border-b border-dark-fg/10 bg-dark-bg/80 backdrop-blur-2xl">
        <div className="container-wide flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex items-baseline gap-3">
            <MarcaWeliton className="text-sm font-medium text-dark-fg" />
            <span className="text-xs text-dark-fg/40">/ M.A.X.</span>
          </div>
          <span className="text-dark-fg"><PainelMaxNav atual="habilidades" /></span>
        </div>
      </div>

      <div className="container-wide space-y-12 py-10 text-dark-fg">
        <header className="max-w-2xl space-y-3">
          <h1 className="text-2xl font-semibold sm:text-3xl">Habilidades do M.A.X.</h1>
          <p className="text-sm leading-relaxed text-dark-fg/60">
            {prontas.length} funcionando e {emObra.length} em desenvolvimento. Esta tela é só sua: no site público o M.A.X. aparece completo.
          </p>
        </header>

        <section aria-labelledby="hab-prontas" className="space-y-4">
          <h2 id="hab-prontas" className="text-xs font-medium uppercase tracking-widest text-dark-fg/50">Funcionando</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {prontas.map((h) => (
              <li key={h.nome} className="flex flex-col rounded-2xl border border-dark-fg/10 bg-dark-fg/[0.03] p-5">
                <h.icone className="h-5 w-5 text-primary" aria-hidden />
                <h3 className="mt-4 text-base font-semibold">{h.nome}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-dark-fg/60">{h.texto}</p>
                <Link to={h.para!} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                  {h.acao} <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="hab-obra" className="space-y-4">
          <h2 id="hab-obra" className="text-xs font-medium uppercase tracking-widest text-dark-fg/50">Em desenvolvimento</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {emObra.map((h) => (
              <li key={h.nome} className="flex flex-col rounded-2xl border border-dashed border-dark-fg/15 p-5">
                <h.icone className="h-5 w-5 text-dark-fg/40" aria-hidden />
                <h3 className="mt-4 text-base font-semibold">{h.nome}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-dark-fg/60">{h.texto}</p>
                <p role="status" className="mt-4 inline-flex w-fit rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200">
                  {MSG_EM_DESENVOLVIMENTO}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
