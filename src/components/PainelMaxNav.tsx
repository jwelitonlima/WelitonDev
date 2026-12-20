import { Link } from "react-router-dom";

/**
 * Navegação do painel unificado do M.A.X.: visitas, briefings e habilidades
 * usam o mesmo login, então basta alternar de área. Herda a cor do texto de onde é usado.
 */
const AREAS = [
  { id: "visitas", rotulo: "Visitas", para: "/admin" },
  { id: "briefings", rotulo: "Briefings", para: "/admin-briefing" },
  { id: "habilidades", rotulo: "Habilidades", para: "/admin-max" },
] as const;

export const PainelMaxNav = ({ atual }: { atual: (typeof AREAS)[number]["id"] }) => (
  <nav aria-label="Áreas do painel do M.A.X." className="inline-flex items-center gap-1 rounded-full border border-current/20 p-0.5 text-xs">
    {AREAS.map((a) => (
      <Link
        key={a.id}
        to={a.para}
        aria-current={a.id === atual ? "page" : undefined}
        className={`rounded-full px-3 py-1.5 font-medium transition-colors ${a.id === atual ? "bg-primary text-primary-foreground" : "opacity-70 hover:opacity-100"}`}
      >
        {a.rotulo}
      </Link>
    ))}
  </nav>
);
