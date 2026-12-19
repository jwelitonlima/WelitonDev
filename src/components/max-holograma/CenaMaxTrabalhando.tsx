import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MaxHologram, type MaoViva } from "./MaxHologram";
import { MaxAura } from "./MaxAura";
import { analyzeFreightsWithAgent, type AgentActionLog } from "@/services/agentService";
import { mockFreights } from "@/data/freightData";

/** As 4 poses do memoji (as mesmas da Hero), cada uma com fundo cinza limpo. */
export interface PosesMax {
  neutro: string;
  positivo: string;
  aceno: string;
  pensando: string;
}

interface Props {
  poses: PosesMax;
  className?: string;
  /** Congela a cena num instante (segundos). Útil pra revisar quadros. */
  tempoFixo?: number;
}

/* ------------------------------------------------------------------ */
/* Design do portfólio (src/index.css): branco/gelo, texto #1d1d1f,     */
/* azul #0071e3, vidro líquido com detalhes de holograma                */
/* ------------------------------------------------------------------ */
const TINTA = "#06306a"; // azul-holograma escuro
const MUDO = "rgba(6,48,106,.58)";
const GELO = "rgba(0,113,227,.08)";
const LINHA = "rgba(0,113,227,.14)";
const AZUL = "#0071e3";
const AZUL_CLARO = "#5ac8fa";
const FONTE = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, "Segoe UI", sans-serif';
const MONO = 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace';

/** Estados do FreteAI (freight-success / warning / danger) e do "seguro". */
const OK = { bg: "rgba(16,185,129,.14)", txt: "#0b7a52", ponto: "#10b981" };
const ATENCAO = { bg: "rgba(245,158,11,.16)", txt: "#9a5b00", ponto: "#f59e0b" };
const RISCO = { bg: "rgba(239,68,68,.13)", txt: "#c0261b", ponto: "#ef4444" };

/* ------------------------------------------------------------------ */
/* Roteiro (ciclo de 34 s): uma pergunta por vez.                      */
/* O M.A.X pergunta, a resposta chega e fica na tela, só então vem a   */
/* próxima pergunta.                                                    */
/*  1) fretes com risco de atraso (agente do FreteAI)                   */
/*  2) quantas pessoas visitaram o portfólio (agente EspIAn)            */
/*  3) se alguma credencial vazou (o próprio M.A.X confere)             */
/* ------------------------------------------------------------------ */
const CICLO = 34;
const T_FALA = [0.6, 11.6, 22.6];
const ATOS = T_FALA.map((f) => ({ ini: f + 2.6, etapas: [f + 2.6, f + 4.4, f + 6.2], fim: f + 8.0 }));
const T_TROCA = [11.2, 22.2]; // resposta lida: o card passa pra pergunta seguinte
const T_CODIGO = ATOS.map((a) => a.ini + 1.0);
const JANELA_CODIGO: [number, number][] = [[ATOS[0].ini + 0.6, T_TROCA[0] - 0.3], [ATOS[1].ini + 0.6, T_TROCA[1] - 0.3], [ATOS[2].ini + 0.6, 33.2]];
const T_FIM_CARD = 33.2;
const CPS = 17; // caracteres por segundo digitados no JSON
const CPS_FALA = 32;

const FALAS = [
  "Agente, quais fretes estão com risco de atraso hoje?",
  "E quantas pessoas visitaram meu portfólio hoje?",
  "Essa eu faço sozinho: vou ver se alguma credencial sua vazou.",
];
/** Rotas do mock do FreteAI (dados públicos, mesmo dataset do dashboard) usadas na análise real. */
const FRETE_POR_CODIGO = new Map(mockFreights.map((f) => [f.code, f]));
const FRETE_EXEMPLO_OK = mockFreights[0]; // sem incidentes, entra na lista pra dar contraste
const labelFrete = (code: string) => {
  const f = FRETE_POR_CODIGO.get(code);
  return f ? `${f.origin.split(",")[0]} → ${f.destination.split(",")[0]}` : code;
};
interface FreteResultado { total: number; logs: AgentActionLog[] }
interface VisitasResultado { total: number; origens: { nome: string; n: number }[] }

const ETAPAS = [
  ["Lendo as entregas de hoje", "Calculando o risco de atraso", "Avisando o gestor no Telegram"],
  ["Lendo os acessos de hoje", "Contando os visitantes únicos", "Separando por origem"],
  ["Consultando bases de vazamento", "Checando as senhas", "Conferindo chaves e tokens"],
];

const CHECAGENS = [
  { nome: "E-mail", detalhe: "Bases públicas", icone: "mail" as const },
  { nome: "Senhas", detalhe: "Sem enviar a senha", icone: "cadeado" as const },
  { nome: "Chaves e tokens", detalhe: "GitHub, Vercel, APIs", icone: "chave" as const },
];

/** Saída que o agente "digita" no painel de código (segmentos já classificados por cor). */
type Cor = "p" | "k" | "s" | "n";
type Linhas = [string, Cor][][];
/** Painel 3 (vazamentos) segue fixo até termos uma chave real pra checar; 1 e 2 são montados em runtime. */
const CODIGO_VAZAMENTOS: Linhas = [
  [["{", "p"]],
  [["  ", "p"], ['"email"', "k"], [": ", "p"], ['"exemplo"', "s"], [",", "p"]],
  [["  ", "p"], ['"senhas_expostas"', "k"], [": ", "p"], ["0", "n"], [",", "p"]],
  [["  ", "p"], ['"chaves_expostas"', "k"], [": ", "p"], ["0", "n"], [",", "p"]],
  [["  ", "p"], ['"risco"', "k"], [": ", "p"], ['"baixo"', "s"]],
  [["}", "p"]],
];
const ORDEM_RISCO: Record<AgentActionLog["riskLevel"], number> = { baixo: 0, medio: 1, alto: 2, critico: 3 };
/** JSON real do agente de fretes: conta os fretes de verdade e o maior risco de verdade. */
function jsonFretes(dados: FreteResultado | null): Linhas {
  const total = dados?.total ?? mockFreights.length;
  const logs = dados?.logs ?? [];
  const maior = logs.reduce<AgentActionLog["riskLevel"] | null>(
    (acc, l) => (!acc || ORDEM_RISCO[l.riskLevel] > ORDEM_RISCO[acc] ? l.riskLevel : acc),
    null,
  );
  return [
    [["{", "p"]],
    [["  ", "p"], ['"analisados"', "k"], [": ", "p"], [String(total), "n"], [",", "p"]],
    [["  ", "p"], ['"em_risco"', "k"], [": ", "p"], [String(logs.length), "n"], [",", "p"]],
    [["  ", "p"], ['"maior_risco"', "k"], [": ", "p"], [`"${maior ?? "baixo"}"`, "s"], [",", "p"]],
    [["  ", "p"], ['"fonte"', "k"], [": ", "p"], ['"agente real do FreteAI"', "s"]],
    [["}", "p"]],
  ];
}
/** JSON real das visitas: vem do Supabase (agregado, sem dado individual). */
function jsonVisitas(dados: VisitasResultado | null): Linhas {
  const total = dados?.total ?? 0;
  const principal = dados?.origens?.[0]?.nome ?? "Direto";
  return [
    [["{", "p"]],
    [["  ", "p"], ['"visitas_hoje"', "k"], [": ", "p"], [String(total), "n"], [",", "p"]],
    [["  ", "p"], ['"origem_principal"', "k"], [": ", "p"], [`"${principal}"`, "s"], [",", "p"]],
    [["  ", "p"], ['"fonte"', "k"], [": ", "p"], ['"Supabase, agregado"', "s"]],
    [["}", "p"]],
  ];
}
const NOME_JSON = ["saida_agente.json", "saida_agente.json", "saida_max.json"];
const COR: Record<Cor, string> = { p: "rgba(255,255,255,.55)", k: "#8fd0ff", s: "#6ee7b7", n: "#fdba74" };
const totalChars = (l: Linhas) => l.flat().reduce((a, [txt]) => a + txt.length, 0);

const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suaviza = (p: number) => 1 - Math.pow(1 - limitar(p), 3);

/* ------------------------------------------------------------------ */
/* Diretor de poses: só o Max da Hero (aceno, joinha, mão no queixo,   */
/* neutro). A troca de pose é um glitch curto do holograma.             */
/* ------------------------------------------------------------------ */
interface Alvo { x: number; y: number; s: number; rz: number; ry: number; rx: number }
type ChaveHero = "neutro" | "positivo" | "aceno" | "pensando";
interface Pose { ate: number; grupo: "hero"; img: ChaveHero; alvo: Alvo; digita?: boolean }
const PARADO: Alvo = { x: 0, y: 0, s: 1, rz: 0, ry: 0, rx: 0 };
const TECLANDO: Alvo = { x: -10, y: 6, s: 1.02, rz: -1, ry: -4, rx: -3 }; // chega pra frente, virado pra tela

const POSES: Pose[] = [];
{
  POSES.push({ ate: T_FALA[0], grupo: "hero", img: "aceno", alvo: PARADO });
  ATOS.forEach((a, i) => {
    POSES.push({ ate: a.etapas[2], grupo: "hero", img: "neutro", alvo: TECLANDO, digita: true }); // escreve a pergunta e procura
    POSES.push({ ate: a.fim, grupo: "hero", img: "pensando", alvo: { x: -6, y: 0, s: 1, rz: 1, ry: -10, rx: 0 } }); // espera a resposta
    POSES.push({ ate: a.fim + 1.4, grupo: "hero", img: "positivo", alvo: { x: -8, y: -6, s: 1.03, rz: 1, ry: -8, rx: 0 } }); // "olha aí"
    POSES.push({ ate: i < 2 ? T_TROCA[i] : 32.4, grupo: "hero", img: "positivo", alvo: { x: 0, y: -12, s: 1.03, rz: 2, ry: -6, rx: 0 } }); // resposta lida
  });
  POSES.push({ ate: CICLO + 1, grupo: "hero", img: "aceno", alvo: PARADO });
}
const poseDe = (c: number) => POSES.find((p) => c < p.ate) ?? POSES[POSES.length - 1];

const ORDEM_HERO: ChaveHero[] = ["neutro", "positivo", "aceno", "pensando"];

/** Cabelo (elipse em px da imagem: centro x, centro y, raio x, raio y) pra flutuar. */
const CABELO_HERO: Record<ChaveHero, number[]> = {
  neutro: [428, 280, 180, 80], positivo: [428, 280, 180, 80], aceno: [470, 293, 156, 76], pensando: [390, 276, 176, 80],
};
type V4 = [number, number, number, number];
const uv = (v: number[], w: number, h: number): V4 => [v[0] / w, v[1] / h, v[2] / w, v[3] / h];
const CABELOS_HERO = ORDEM_HERO.map((k) => uv(CABELO_HERO[k], 864, 1184));
/** Mãos reais do Max da Hero: aceno balança no pulso, joinha balança, dedos batucam no queixo. */
const MAOS_HERO: (MaoViva | null)[] = [
  null, // neutro
  { elipse: uv([360, 940, 110, 150], 864, 1184), pulso: [400 / 864, 1110 / 1184], giro: 0.07, freq: 5 }, // joinha
  { elipse: uv([176, 150, 125, 130], 864, 1184), pulso: [200 / 864, 285 / 1184], giro: 0.2, freq: 7 }, // aceno
  { elipse: uv([440, 755, 110, 90], 864, 1184), dedoPx: 36 }, // dedos no queixo
];

class Mola {
  valor = 0;
  vel = 0;
  constructor(private rigidez: number, private amortecimento: number, inicial = 0) {
    this.valor = inicial;
  }
  passo(alvo: number, dt: number) {
    const forca = (alvo - this.valor) * this.rigidez - this.vel * this.amortecimento;
    this.vel += forca * dt;
    this.valor += this.vel * dt;
    return this.valor;
  }
}

/* ------------------------------------------------------------------ */
/* Layouts: tela larga e celular. Coordenadas em px de "projeto";      */
/* o palco inteiro é escalado pra caber na largura real.                */
/* ------------------------------------------------------------------ */
interface Caixa { l: number; t: number; w: number; h: number }
interface Layout {
  W: number; H: number;
  tela: Caixa; giroTela: number;
  hero: Caixa;
  base: number;
  fio: string | null; // dos dedos até a tela
}
const PAISAGEM: Layout = {
  W: 1280, H: 744,
  tela: { l: 36, t: 40, w: 780, h: 620 }, giroTela: -9,
  hero: { l: 744, t: 50, w: 496, h: 680 },
  base: 718,
  fio: "M 900 632 C 870 640, 840 620, 806 560",
};
const RETRATO: Layout = {
  W: 720, H: 1160,
  tela: { l: 24, t: 20, w: 672, h: 560 }, giroTela: 0,
  hero: { l: 150, t: 560, w: 440, h: 602 },
  base: 1138,
  fio: null,
};

/* ------------------------------------------------------------------ */

/**
 * Cena do M.A.X trabalhando: o holograma da Hero (memoji em WebGL, cabelo
 * flutuando) diante de uma tela grande de holograma. Ele vira pra tela, e faz três
 * perguntas, uma de cada vez: fretes em risco,
 * visitas do portfólio e vazamento de credenciais. Cada resposta aparece e
 * fica na tela antes da próxima. Loop de 34 s; o palco escala pela largura.
 */
export function CenaMaxTrabalhando({ poses, className = "", tempoFixo }: Props) {
  const raizRef = useRef<HTMLDivElement | null>(null);
  const maxRef = useRef<HTMLDivElement | null>(null);
  const inicioRef = useRef(typeof performance !== "undefined" ? performance.now() : 0);
  const visivelRef = useRef(true);
  const [largura, setLargura] = useState(960);
  const [t, setT] = useState(tempoFixo ?? 0);
  const reduzido = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const congelado = tempoFixo !== undefined || reduzido;
  const tCongelado = tempoFixo ?? 10.0; // sem movimento: primeira resposta na tela

  /* ---- dados reais: frete (agente do FreteAI) e visitas (Supabase, agregado) ---- */
  const [frete, setFrete] = useState<FreteResultado | null>(null);
  const [visitas, setVisitas] = useState<VisitasResultado | null>(null);
  useEffect(() => {
    let ativo = true;
    analyzeFreightsWithAgent(mockFreights)
      .then((r) => { if (ativo) setFrete({ total: mockFreights.length, logs: r.logs }); })
      .catch(() => { if (ativo) setFrete({ total: mockFreights.length, logs: [] }); });
    fetch("/api/visitas/resumo")
      .then((r) => r.json())
      .then((d) => { if (ativo) setVisitas({ total: Number(d?.visitas) || 0, origens: Array.isArray(d?.origens) ? d.origens : [] }); })
      .catch(() => { if (ativo) setVisitas({ total: 0, origens: [] }); });
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    const el = raizRef.current;
    if (!el) return;
    const medir = () => setLargura(el.getBoundingClientRect().width || 960);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = raizRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { visivelRef.current = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // relógio da cena (~16 quadros/s pro React; holograma e poses rodam a 60 fps)
  useEffect(() => {
    if (congelado) {
      setT(tCongelado);
      return;
    }
    const id = window.setInterval(() => {
      if (visivelRef.current) setT(((performance.now() - inicioRef.current) / 1000) % CICLO);
    }, 60);
    return () => window.clearInterval(id);
  }, [congelado, tCongelado]);

  // diretor: move o holograma (chega pra frente, vira pra tela, comemora) com molas
  useEffect(() => {
    const el = maxRef.current;
    if (!el) return;
    const escreve = (x: number, y: number, sc: number, rz: number, ry: number, rx: number) => {
      el.style.transform = `perspective(1100px) translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    };
    if (congelado) {
      const a = poseDe(tCongelado % CICLO).alvo;
      escreve(a.x, a.y, a.s, a.rz, a.ry, a.rx);
      return;
    }
    const m = { x: new Mola(40, 9), y: new Mola(55, 9), s: new Mola(45, 10, 1), rz: new Mola(40, 9), ry: new Mola(36, 9), rx: new Mola(40, 9) };
    let anterior = performance.now();
    let raf = 0;
    const quadro = (agora: number) => {
      raf = requestAnimationFrame(quadro);
      if (!visivelRef.current) { anterior = agora; return; }
      const dt = Math.min(0.05, Math.max(0.001, (agora - anterior) / 1000));
      anterior = agora;
      const seg = (agora - inicioRef.current) / 1000;
      const p = poseDe(seg % CICLO);
      const a = p.alvo;
      const procura = p.digita ? 2.5 * Math.sin(seg * 2.2) : 0; // o olhar varre a tela enquanto tecla
      escreve(
        m.x.passo(a.x, dt),
        m.y.passo(a.y + 3.5 * Math.sin(seg * 1.3) + (p.digita ? 1.2 * Math.sin(seg * 9) : 0), dt),
        m.s.passo(a.s, dt),
        m.rz.passo(a.rz + 0.6 * Math.sin(seg * 0.9), dt),
        m.ry.passo(a.ry + procura + 1.5 * Math.sin(seg * 0.6), dt),
        m.rx.passo(a.rx, dt),
      );
    };
    raf = requestAnimationFrame(quadro);
    return () => cancelAnimationFrame(raf);
  }, [congelado, tCongelado]);

  const retrato = largura < 680;
  const L = retrato ? RETRATO : PAISAGEM;
  const escala = largura / L.W;
  const c = t % CICLO;

  const pose = poseDe(c);
  // cada camada guarda a última imagem dela, pra trocar sem "piscar" outra pose
  const ultimaHero = useRef(2);
  ultimaHero.current = ORDEM_HERO.indexOf(pose.img as ChaveHero);
  const imgsHero = ORDEM_HERO.map((k) => poses[k]);

  /* ---- estado das três perguntas ---- */
  const ato = c < T_TROCA[0] ? 0 : c < T_TROCA[1] ? 1 : 2;
  const telaVisivel = c > 0.2 && c < T_FIM_CARD;
  const falaAtiva = T_FALA.some((tf, i) => c >= tf && c < tf + FALAS[i].length / CPS_FALA + 0.2);
  const textoFala = FALAS[ato].slice(0, Math.max(0, Math.floor((c - T_FALA[ato]) * CPS_FALA)));
  const concluidoAto = ATOS.map((a) => c >= a.fim);
  const bordaOk = c >= ATOS[ato].fim;
  const codigoVisivel = c >= JANELA_CODIGO[ato][0] && c < JANELA_CODIGO[ato][1];
  const cx = L.hero.l + L.hero.w / 2;

  const camada = (ativa: boolean): CSSProperties => ({
    position: "absolute", inset: 0, opacity: ativa ? 1 : 0, transition: "opacity .32s ease",
  });

  return (
    <div
      ref={raizRef}
      className={`cmt ${className}`}
      style={{ position: "relative", width: "100%", height: L.H * escala, borderRadius: 28 * Math.min(1, escala * 1.4), overflow: "hidden", fontFamily: FONTE, background: "#f5f5f7", textShadow: "0 0 12px rgba(90,200,250,.35)" }}
      role="img"
      aria-label="M.A.X (lê-se Max), o holograma do Weliton, vira para uma tela grande de holograma, tecla com as próprias mãos e faz três perguntas, uma de cada vez: quais fretes têm risco de atraso, quantas pessoas visitaram o portfólio e se alguma credencial do Weliton vazou. Cada resposta aparece antes da próxima pergunta."
    >
      <style>{ESTILOS}</style>
      <div aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: L.W, height: L.H, transform: `scale(${escala})`, transformOrigin: "0 0" }}>
        {/* estúdio claro: luz suave e grade de pontos bem leve */}
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(70% 80% at ${(cx / L.W) * 100}% 60%, #ffffff 0%, #f5f5f7 55%, #eaeaf0 100%)` }} />
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(0,113,227,.13) 1px, transparent 1.4px)", backgroundSize: "26px 26px", WebkitMaskImage: "radial-gradient(70% 70% at 50% 50%, #000 0%, transparent 100%)", maskImage: "radial-gradient(70% 70% at 50% 50%, #000 0%, transparent 100%)" }} />

        {/* base da projeção: brilho plano no chão, sem cone de luz */}
        <div style={{ position: "absolute", left: cx - 180, top: L.base - 24, width: 360, height: 48, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,113,227,.30), rgba(90,200,250,.14) 55%, transparent)", filter: "blur(4px)" }} />
        <div className="cmt-pisca-lento" style={{ position: "absolute", left: cx - 125, top: L.base - 8, width: 250, height: 16, borderRadius: "50%", border: "1.5px solid rgba(0,113,227,.35)" }} />

        {/* a tela grande do M.A.X, levemente virada pra ele */}
        <div style={{ position: "absolute", left: L.tela.l, top: L.tela.t, width: L.tela.w, height: L.tela.h, transform: `perspective(1700px) rotateY(${L.giroTela}deg)`, transformOrigin: "100% 50%" }}>
          <Painel caixa={{ l: 0, t: 0, w: L.tela.w, h: L.tela.h }} flutua="a" visivel={telaVisivel} borda={bordaOk ? "rgba(16,185,129,.55)" : undefined}>
            {/* barra de cima: a pergunta da vez */}
            <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "0 34px", height: 104, borderBottom: `1px solid ${LINHA}` }}>
              <AvatarHolo src={poses.neutro} />
              <div style={{ flex: 1, minWidth: 0, lineHeight: 1.3 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: 15, fontWeight: 600, color: AZUL, letterSpacing: ".02em" }}>M.A.X</span>
                  <span style={{ fontSize: 13, color: MUDO }}>Pergunta {ato + 1} de 3</span>
                  <Onda ativa={falaAtiva} />
                </div>
                <div style={{ fontSize: 19, fontWeight: 500, color: TINTA, letterSpacing: "-0.012em", minHeight: 25 }}>
                  {textoFala}
                  {falaAtiva && <span className="cmt-cursor" style={{ background: AZUL, height: 18, width: 2 }} />}
                </div>
              </div>
            </div>
            {/* corpo: a resposta + o JSON ao lado */}
            <div style={{ position: "absolute", left: 0, right: 0, top: 104, bottom: 0, display: "flex" }}>
              <div style={{ position: "relative", flex: 1 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ position: "absolute", inset: 0, opacity: ato === i ? 1 : 0, transition: "opacity .55s ease" }}>
                    {i === 0 && <CorpoFretes c={c} concluido={concluidoAto[0]} dados={frete} />}
                    {i === 1 && <CorpoVisitas c={c} concluido={concluidoAto[1]} dados={visitas} />}
                    {i === 2 && <CorpoVazamentos c={c} concluido={concluidoAto[2]} />}
                  </div>
                ))}
              </div>
              {!retrato && (
                <div style={{ width: 268, margin: "22px 22px 22px 0", borderRadius: 20, background: "linear-gradient(160deg, rgba(10,30,70,.88), rgba(6,48,106,.80))", boxShadow: "inset 0 1px 0 rgba(180,220,255,.35), 0 0 0 1px rgba(90,200,250,.35)", padding: "18px 18px", boxSizing: "border-box", opacity: codigoVisivel ? 1 : 0.35, transition: "opacity .5s", textShadow: "0 0 10px rgba(143,227,255,.45)" }}>
                  <div style={{ fontSize: 12.5, color: "rgba(190,230,255,.72)", marginBottom: 10, fontFamily: MONO }}>{NOME_JSON[ato]}</div>
                  <pre style={{ margin: 0, fontFamily: MONO, fontSize: 12.5, lineHeight: 1.55, color: "#f2f6ff" }}>
                    {codigoVisivel && (
                      <Digitado
                        codigo={ato === 0 ? jsonFretes(frete) : ato === 1 ? jsonVisitas(visitas) : CODIGO_VAZAMENTOS}
                        quantos={Math.floor(limitar((c - T_CODIGO[ato]) * CPS, 0, 400))}
                      />
                    )}
                  </pre>
                </div>
              )}
            </div>
          </Painel>
        </div>

        {/* o M.A.X: holograma da Hero */}
        <div ref={maxRef} style={{ position: "absolute", inset: 0, transformOrigin: `${cx}px ${L.base}px`, willChange: "transform" }}>
          <div style={{ position: "absolute", left: L.hero.l, top: L.hero.t, width: L.hero.w, height: L.hero.h, transform: "perspective(1100px) rotateY(-14deg)", WebkitMaskImage: FUNDO_MAX, maskImage: FUNDO_MAX }}>
            <div style={camada(true)}>
              <MaxAura state="idle" amplitude={0} intensity={1} />
              <MaxHologram imagens={imgsHero} indice={ultimaHero.current} cabelos={CABELOS_HERO} maos={MAOS_HERO} digitando />
            </div>
          </div>
        </div>
        {/* clarão curto na troca de pose (o holograma "re-projeta") */}
        <div key={pose.img} className="cmt-reprojeta" style={{ position: "absolute", left: cx - 220, top: L.hero.t, width: 440, height: L.base - L.hero.t, background: "radial-gradient(closest-side, rgba(90,200,250,.35), transparent)", pointerEvents: "none" }} />
      </div>
    </div>
  );
}

const FUNDO_MAX = "linear-gradient(to bottom, #000 0, #000 84%, transparent 100%)";

/* ------------------------------------------------------------------ */
/* Corpos dos cards                                                    */
/* ------------------------------------------------------------------ */
type Tom = "espera" | "ativo" | "ok";

function CabecalhoCard({ titulo, sub, estado, tom, icone }: { titulo: string; sub: string; estado: string; tom: Tom; icone: ReactNode }) {
  const cores = {
    espera: { txt: MUDO, bg: GELO, ponto: "rgba(0,0,0,.28)" },
    ativo: { txt: AZUL, bg: "rgba(0,113,227,.12)", ponto: AZUL },
    ok: { txt: OK.txt, bg: OK.bg, ponto: OK.ponto },
  }[tom];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <span style={{ width: 40, height: 40, borderRadius: 99, background: "rgba(0,113,227,.09)", display: "grid", placeItems: "center", flex: "none" }}>{icone}</span>
      <div style={{ lineHeight: 1.2, minWidth: 0 }}>
        <div style={{ fontSize: 20, fontWeight: 600, color: TINTA, letterSpacing: "-0.018em", whiteSpace: "nowrap" }}>{titulo}</div>
        <div style={{ fontSize: 14.5, color: MUDO, marginTop: 3, whiteSpace: "nowrap" }}>{sub}</div>
      </div>
      <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 500, padding: "7px 14px", borderRadius: 99, color: cores.txt, background: cores.bg, transition: "all .4s", whiteSpace: "nowrap" }}>
        <span className={tom === "ativo" ? "cmt-pisca" : ""} style={{ width: 8, height: 8, borderRadius: 99, background: cores.ponto }} />
        {estado}
      </span>
    </div>
  );
}

function RodapeProgresso({ progresso, concluido, texto }: { progresso: number; concluido: boolean; texto: string }) {
  return (
    <div style={{ marginTop: "auto" }}>
      <div style={{ height: 6, borderRadius: 99, background: GELO, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${(concluido ? 1 : progresso) * 100}%`, borderRadius: 99, background: concluido ? OK.ponto : `linear-gradient(90deg, ${AZUL}, ${AZUL_CLARO})`, transition: "width .12s linear, background .4s" }} />
      </div>
      <div style={{ marginTop: 11, fontSize: 15.5, color: concluido ? OK.txt : MUDO, fontWeight: concluido ? 500 : 400, minHeight: 22, transition: "color .4s" }}>{texto}</div>
    </div>
  );
}

const traco = { fill: "none", stroke: AZUL, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const ICONE_CAMINHAO = (
  <svg width="21" height="21" viewBox="0 0 20 20" {...traco}>
    <path d="M2.5 5.5h9v8h-9zM11.5 8.5h3.4l2.6 2.6v2.4h-6" />
    <circle cx="6" cy="14.6" r="1.7" fill="#fff" />
    <circle cx="14" cy="14.6" r="1.7" fill="#fff" />
  </svg>
);
const ICONE_ROBO = (
  <svg width="20" height="20" viewBox="0 0 20 20" {...traco}>
    <rect x="3" y="5.5" width="14" height="10" rx="3" />
    <path d="M10 5.5V3M7.2 10.5v.01M12.8 10.5v.01M8 13h4" />
  </svg>
);
const ICONE_ESCUDO = (
  <svg width="20" height="20" viewBox="0 0 20 20" {...traco}>
    <path d="M10 2.5 16 5v4.6c0 3.6-2.4 6.2-6 7.9-3.6-1.7-6-4.3-6-7.9V5z" />
    <path d="m7.2 10 2 2 3.6-3.8" />
  </svg>
);

const indiceEtapa = (c: number, a: { etapas: number[] }) => (c < a.etapas[0] ? -1 : c < a.etapas[1] ? 0 : c < a.etapas[2] ? 1 : 2);

/** Tarefa 1: o agente do FreteAI aponta os fretes com risco de atraso (análise real, mesma rota de api/frete/analisar). */
function CorpoFretes({ c, concluido, dados }: { c: number; concluido: boolean; dados: FreteResultado | null }) {
  const a = ATOS[0];
  const etapa = indiceEtapa(c, a);
  const ativo = c >= a.ini && c < a.fim;
  const logs = dados?.logs ?? [];
  const emRisco = logs.length;
  const numero = c < a.etapas[1] ? 0 : c < a.etapas[2] ? Math.min(emRisco, Math.round((emRisco + 0.4) * suaviza((c - a.etapas[1]) / 1.4))) : emRisco;
  const LARGURA: Record<AgentActionLog["riskLevel"], number> = { baixo: 16, medio: 48, alto: 75, critico: 92 };
  const linhas = [
    ...logs.map((l) => ({
      codigo: l.freightCode,
      rota: labelFrete(l.freightCode),
      tom: l.riskLevel === "medio" ? ATENCAO : l.riskLevel === "baixo" ? OK : RISCO,
      rotulo: l.riskLevel === "baixo" ? "No prazo" : l.riskLevel === "medio" ? "Atenção" : "Risco",
      largura: LARGURA[l.riskLevel],
    })),
    { codigo: FRETE_EXEMPLO_OK.code, rota: labelFrete(FRETE_EXEMPLO_OK.code), tom: OK, rotulo: "No prazo", largura: 14 },
  ].slice(0, 4);
  return (
    <div style={{ padding: "26px 38px 30px", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
      <CabecalhoCard
        titulo="Agente de fretes" sub="FreteAI, entregas de hoje" icone={ICONE_CAMINHAO}
        estado={c < a.ini ? "Esperando" : concluido ? "Concluído" : "Analisando"} tom={c < a.ini ? "espera" : concluido ? "ok" : "ativo"}
      />
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 14 }}>
        <div style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1, color: numero > 0 ? RISCO.txt : TINTA, fontVariantNumeric: "tabular-nums", minWidth: 38, transition: "color .4s" }}>{numero}</div>
        <div style={{ fontSize: 16.5, color: MUDO, paddingBottom: 6, lineHeight: 1.2 }}>fretes com risco<br />de atraso hoje</div>
      </div>
      <div style={{ marginTop: 12, borderTop: `1px solid ${LINHA}` }}>
        {linhas.map((f, i) => {
          const aparece = c >= a.etapas[2] - 0.8 + 0.25 * i;
          return (
            <div key={f.codigo} style={{ display: "flex", alignItems: "center", gap: 12, height: 50, borderBottom: `1px solid ${LINHA}` }}>
              <span style={{ flex: 1, minWidth: 0, lineHeight: 1.25 }}>
                <span style={{ display: "block", fontSize: 15, fontWeight: 500, color: TINTA, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.rota}</span>
                <span style={{ display: "block", height: 4, marginTop: 6, borderRadius: 99, background: GELO, overflow: "hidden" }}>
                  <span style={{ display: "block", height: "100%", width: aparece ? `${f.largura}%` : "0%", borderRadius: 99, background: f.tom.ponto, transition: "width .8s cubic-bezier(.16,1,.3,1)" }} />
                </span>
              </span>
              <span style={{ width: 82, textAlign: "center", fontSize: 13, fontWeight: 600, padding: "5px 0", borderRadius: 99, background: aparece ? f.tom.bg : GELO, color: aparece ? f.tom.txt : MUDO, transition: "all .4s" }}>{aparece ? f.rotulo : "·"}</span>
            </div>
          );
        })}
      </div>
      <RodapeProgresso
        progresso={limitar((c - a.ini) / (a.fim - a.ini))} concluido={concluido}
        texto={concluido ? `${emRisco} ${emRisco === 1 ? "frete pede" : "fretes pedem"} atenção, segundo o agente real do FreteAI.` : ativo && etapa >= 0 ? `Etapa ${etapa + 1} de 3: ${ETAPAS[0][etapa]}` : "Esperando o pedido do M.A.X"}
      />
    </div>
  );
}

/** Tarefa 2: o agente conta quantas pessoas entraram no portfólio hoje (Supabase, só agregado). */
function CorpoVisitas({ c, concluido, dados }: { c: number; concluido: boolean; dados: VisitasResultado | null }) {
  const a = ATOS[1];
  const etapa = indiceEtapa(c, a);
  const total = dados?.total ?? 0;
  const origens = dados?.origens?.length ? dados.origens : [{ nome: "Direto", n: 0 }];
  const numero = c < a.etapas[1] ? 0 : c < a.etapas[2] ? Math.round(total * suaviza((c - a.etapas[1]) / (a.etapas[2] - a.etapas[1]))) : total;
  const ativo = c >= a.ini && c < a.fim;
  const maior = Math.max(1, ...origens.map((f) => f.n));
  return (
    <div style={{ padding: "26px 38px 30px", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
      <CabecalhoCard
        titulo="Agente do portfólio" sub="M.A.X, visitantes de hoje" icone={ICONE_ROBO}
        estado={c < a.ini ? "Esperando" : concluido ? "Concluído" : "Contando"} tom={c < a.ini ? "espera" : concluido ? "ok" : "ativo"}
      />
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 14 }}>
        <div style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1, color: TINTA, fontVariantNumeric: "tabular-nums", minWidth: 112 }}>{numero}</div>
        <div style={{ fontSize: 16.5, color: MUDO, paddingBottom: 6, lineHeight: 1.2 }}>pessoas entraram<br />no portfólio hoje</div>
      </div>
      <div style={{ marginTop: 12, borderTop: `1px solid ${LINHA}` }}>
        {origens.slice(0, 4).map((f, i) => {
          const aparece = c >= a.etapas[2] + 0.2 * i;
          return (
            <div key={f.nome} style={{ display: "flex", alignItems: "center", gap: 14, height: 50, borderBottom: `1px solid ${LINHA}` }}>
              <span style={{ width: 84, fontSize: 15.5, fontWeight: 500, color: TINTA, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.nome}</span>
              <span style={{ flex: 1, height: 6, borderRadius: 99, background: GELO, overflow: "hidden" }}>
                <span style={{ display: "block", height: "100%", width: aparece ? `${(f.n / maior) * 100}%` : "0%", borderRadius: 99, background: `linear-gradient(90deg, ${AZUL}, ${AZUL_CLARO})`, transition: "width .8s cubic-bezier(.16,1,.3,1)" }} />
              </span>
              <span style={{ width: 34, textAlign: "right", fontSize: 15.5, color: aparece ? TINTA : MUDO, fontVariantNumeric: "tabular-nums", transition: "color .3s" }}>{aparece ? f.n : "·"}</span>
            </div>
          );
        })}
      </div>
      <RodapeProgresso
        progresso={limitar((c - a.ini) / (a.fim - a.ini))} concluido={concluido}
        texto={concluido ? `${total} ${total === 1 ? "pessoa entrou" : "pessoas entraram"}${origens[0]?.n ? `, a maioria veio de ${origens[0].nome}` : ""}.` : ativo && etapa >= 0 ? `Etapa ${etapa + 1} de 3: ${ETAPAS[1][etapa]}` : "Esperando o pedido do M.A.X"}
      />
    </div>
  );
}

/** Tarefa 3: o próprio M.A.X confere e-mail e credenciais. */
function CorpoVazamentos({ c, concluido }: { c: number; concluido: boolean }) {
  const a = ATOS[2];
  const ativo = c >= a.ini && c < a.fim;
  const etapa = indiceEtapa(c, a);
  return (
    <div style={{ padding: "26px 38px 30px", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
      <CabecalhoCard
        titulo="Vazamentos" sub="M.A.X, dados de exemplo" icone={ICONE_ESCUDO}
        estado={c < a.ini ? "Esperando" : concluido ? "Seguro" : "Verificando"} tom={c < a.ini ? "espera" : concluido ? "ok" : "ativo"}
      />
      <div style={{ marginTop: 18, borderTop: `1px solid ${LINHA}` }}>
        {CHECAGENS.map((ch, i) => {
          const ini = a.etapas[i];
          const estado: "espera" | "verificando" | "seguro" = c < ini ? "espera" : c < ini + 2.1 ? "verificando" : "seguro";
          return (
            <div key={ch.nome} style={{ display: "flex", alignItems: "center", gap: 14, height: 76, borderBottom: `1px solid ${LINHA}` }}>
              <span style={{ width: 38, height: 38, borderRadius: 99, background: "rgba(0,113,227,.09)", display: "grid", placeItems: "center", flex: "none" }}>
                <IconeChecagem tipo={ch.icone} />
              </span>
              <span style={{ lineHeight: 1.25, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 16.5, fontWeight: 500, color: estado === "espera" ? MUDO : TINTA, letterSpacing: "-0.01em", transition: "color .3s", whiteSpace: "nowrap" }}>{ch.nome}</span>
                <span style={{ display: "block", fontSize: 13.5, color: MUDO, whiteSpace: "nowrap" }}>{ch.detalhe}</span>
              </span>
              <span style={{ marginLeft: "auto" }}>
                {estado === "espera" && <span style={{ fontSize: 13.5, color: MUDO, padding: "6px 14px", borderRadius: 99, background: GELO }}>Na fila</span>}
                {estado === "verificando" && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 500, color: AZUL, padding: "6px 14px", borderRadius: 99, background: "rgba(0,113,227,.12)" }}>
                    <span className="cmt-giro" style={{ width: 13, height: 13, borderRadius: 99, boxSizing: "border-box", border: "2px solid rgba(0,113,227,.25)", borderTopColor: AZUL }} />
                    Verificando
                  </span>
                )}
                {estado === "seguro" && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13.5, fontWeight: 600, color: OK.txt, padding: "6px 12px", borderRadius: 99, background: OK.bg, animation: "cmt-entra .4s cubic-bezier(.16,1,.3,1)", whiteSpace: "nowrap" }}>
                    <svg width="13" height="13" viewBox="0 0 12 12"><path d="M2.3 6.4 4.9 9 9.8 3.4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    Nenhum vazamento
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
      <RodapeProgresso
        progresso={limitar((c - a.ini) / (a.fim - a.ini))} concluido={concluido}
        texto={concluido ? "Nenhum vazamento nos dados de exemplo (em breve, checagem real)." : ativo && etapa >= 0 ? `Etapa ${etapa + 1} de 3: ${ETAPAS[2][etapa]}` : "Pronto pra verificar"}
      />
    </div>
  );
}

function IconeChecagem({ tipo }: { tipo: "mail" | "cadeado" | "chave" }) {
  const base = { width: 19, height: 19, viewBox: "0 0 20 20", ...traco };
  if (tipo === "mail") return <svg {...base}><rect x="2.5" y="4.5" width="15" height="11" rx="3" /><path d="m3.5 6.5 6.5 5 6.5-5" /></svg>;
  if (tipo === "cadeado") return <svg {...base}><rect x="4" y="9" width="12" height="8" rx="2.5" /><path d="M6.8 9V6.6a3.2 3.2 0 0 1 6.4 0V9" /></svg>;
  return <svg {...base}><circle cx="6.5" cy="12.5" r="3.4" /><path d="m9 10 7-7M13.5 6.5l2 2M11.5 8.5l1.5 1.5" /></svg>;
}

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

/** Vidro líquido claro: translúcido, desfoque + saturação, brilho especular, anel e luz azul. */
const VIDRO: CSSProperties = {
  background: "linear-gradient(145deg, rgba(225,242,255,.78) 0%, rgba(205,232,255,.52) 60%, rgba(225,244,255,.66) 100%)",
  backdropFilter: "blur(22px) saturate(180%)",
  WebkitBackdropFilter: "blur(22px) saturate(180%)",
  boxShadow: "inset 0 1.5px 0 rgba(255,255,255,.95), inset 0 -1px 0 rgba(0,113,227,.07), 0 0 0 1px rgba(0,113,227,.17), 0 0 30px -6px rgba(0,113,227,.28), 0 30px 60px -28px rgba(20,50,100,.34)",
};
const VIDRO_ESCURO: CSSProperties = {
  background: "linear-gradient(145deg, rgba(14,24,46,.88), rgba(10,40,90,.78))",
  boxShadow: "inset 0 1.5px 0 rgba(180,220,255,.35), 0 0 0 1px rgba(90,200,250,.40), 0 0 30px -4px rgba(0,113,227,.45), 0 30px 60px -28px rgba(10,30,70,.55)",
};

/** Cantos de "projeção" (mira de HUD) nos quatro cantos do card. */
function Cantos({ escuro }: { escuro?: boolean }) {
  const cor = escuro ? "#8fe3ff" : AZUL;
  const base: CSSProperties = { position: "absolute", width: 20, height: 20, borderColor: cor, borderStyle: "solid", borderWidth: 0, opacity: 0.85, filter: `drop-shadow(0 0 4px ${escuro ? "rgba(143,227,255,.9)" : "rgba(41,151,255,.55)"})`, pointerEvents: "none" };
  const m = 14;
  return (
    <>
      <span style={{ ...base, left: m, top: m, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 8 }} />
      <span style={{ ...base, right: m, top: m, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 8 }} />
      <span style={{ ...base, left: m, bottom: m, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 8 }} />
      <span style={{ ...base, right: m, bottom: m, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 8 }} />
    </>
  );
}

function Painel({ caixa, flutua, children, escuro, borda, visivel = true }: {
  caixa: Caixa; flutua: "a" | "b"; children: ReactNode; escuro?: boolean; borda?: string; visivel?: boolean;
}) {
  const estilo: CSSProperties = {
    position: "absolute", left: caixa.l, top: caixa.t, width: caixa.w, height: caixa.h,
    opacity: visivel ? 1 : 0, transform: visivel ? "none" : "translateY(10px)", transition: "opacity .6s ease, transform .6s cubic-bezier(.16,1,.3,1)",
  };
  const vidro = escuro ? { ...VIDRO, ...VIDRO_ESCURO } : VIDRO;
  return (
    <div style={estilo}>
      <div className={flutua === "a" ? "cmt-flutua-a" : "cmt-flutua-b"} style={{ width: "100%", height: "100%" }}>
        <div
          style={{
            width: "100%", height: "100%", borderRadius: 28, position: "relative", overflow: "hidden", ...vidro,
            ...(borda ? { boxShadow: `${vidro.boxShadow}, 0 0 0 1.5px ${borda}` } : null),
            transition: "box-shadow .6s",
          }}
        >
          {/* reflexo de luz no canto, como no vidro líquido */}
          <div style={{ position: "absolute", inset: 0, background: `radial-gradient(120% 70% at 0% 0%, rgba(255,255,255,${escuro ? ".12" : ".55"}), rgba(255,255,255,0) 55%)`, pointerEvents: "none" }} />
          <div className="cmt-brilho" style={{ position: "absolute", top: 0, bottom: 0, width: "38%", left: "-50%", background: "linear-gradient(100deg, rgba(255,255,255,0), rgba(255,255,255,.35), rgba(255,255,255,0))", pointerEvents: "none" }} />
          {/* linhas de varredura do holograma + faixa de varredura que desce */}
          <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(0deg, ${escuro ? "rgba(170,225,255,.06)" : "rgba(0,113,227,.07)"} 0 1px, transparent 1px 4px)`, pointerEvents: "none" }} />
          <div className="cmt-varre" style={{ position: "absolute", left: 0, right: 0, height: 90, top: -90, background: `linear-gradient(180deg, rgba(41,151,255,0), rgba(41,151,255,${escuro ? ".14" : ".10"}) 85%, rgba(90,200,250,${escuro ? ".50" : ".34"}) 100%)`, pointerEvents: "none" }} />
          <div className="cmt-holo" style={{ position: "relative", height: "100%" }}>{children}</div>
          <Cantos escuro={escuro} />
        </div>
      </div>
    </div>
  );
}

/** Avatar do card do M.A.X: o mesmo holograma (WebGL), recortado no rosto. */
function AvatarHolo({ src }: { src: string }) {
  return (
    <div
      style={{
        width: 68, height: 68, borderRadius: 99, overflow: "hidden", position: "relative", flex: "none",
        background: "radial-gradient(circle at 50% 35%, #ffffff, #e8f2ff)",
        boxShadow: "0 0 0 2px rgba(255,255,255,.95), 0 0 0 3.5px rgba(0,113,227,.55), 0 0 22px rgba(41,151,255,.55)",
      }}
    >
      <div style={{ position: "absolute", width: 156, height: 214, left: -44, top: -38 }}>
        <MaxHologram imagens={[src]} indice={0} cabelos={[CABELOS_HERO[0]]} />
      </div>
    </div>
  );
}

/** Ondinha de "falando": barras que dançam enquanto o texto é digitado. */
function Onda({ ativa }: { ativa: boolean }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, height: 16 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={ativa ? "cmt-onda" : ""} style={{ width: 3, height: ativa ? 14 : 4, borderRadius: 3, background: AZUL_CLARO, opacity: ativa ? 1 : 0.5, animationDelay: `${i * 0.11}s`, transformOrigin: "center", transition: "height .3s, opacity .3s" }} />
      ))}
    </span>
  );
}

function Digitado({ codigo, quantos }: { codigo: Linhas; quantos: number }) {
  let restante = quantos;
  let linhaAtual = 0;
  const linhas = codigo.map((segs, li) =>
    segs.map(([txt, cor], si) => {
      if (restante <= 0) return null;
      const pedaco = txt.slice(0, restante);
      restante -= pedaco.length;
      linhaAtual = li;
      return <span key={si} style={{ color: COR[cor] }}>{pedaco}</span>;
    }),
  );
  const terminou = quantos >= totalChars(codigo);
  return (
    <>
      {linhas.map((partes, li) => (
        <div key={li} style={{ minHeight: "1.45em", whiteSpace: "pre" }}>
          {partes}
          {!terminou && li === linhaAtual && <span className="cmt-cursor" />}
        </div>
      ))}
    </>
  );
}

const ESTILOS = `
.cmt .cmt-respira{transform-origin:50% 100%;animation:cmt-respira 9s ease-in-out infinite alternate}
@keyframes cmt-respira{from{transform:scale(1)}to{transform:scale(1.012)}}
.cmt .cmt-flutua-a{animation:cmt-boia 7.5s ease-in-out infinite alternate}
.cmt .cmt-flutua-b{animation:cmt-boia 9.5s ease-in-out -3s infinite alternate}
@keyframes cmt-boia{from{transform:translateY(0)}to{transform:translateY(-6px)}}
.cmt .cmt-fluxo{animation:cmt-corre 1.1s linear infinite}
@keyframes cmt-corre{to{stroke-dashoffset:-32}}
.cmt .cmt-giro{animation:cmt-gira .9s linear infinite}
@keyframes cmt-gira{to{transform:rotate(360deg)}}
.cmt .cmt-pisca{animation:cmt-pisca 1.2s ease-in-out infinite}
@keyframes cmt-pisca{50%{opacity:.35}}
@keyframes cmt-entra{from{opacity:0;transform:translate(-6px,6px) scale(.8)}to{opacity:1;transform:none}}
.cmt .cmt-cursor{display:inline-block;width:9px;height:16px;vertical-align:-3px;margin-left:2px;background:#7cc0ff;animation:cmt-pisca .8s steps(1) infinite}
.cmt .cmt-brilho{animation:cmt-passa 7s ease-in-out infinite}
@keyframes cmt-passa{0%,55%{left:-50%}100%{left:130%}}
.cmt .cmt-varre{animation:cmt-desce 6.5s linear infinite}
@keyframes cmt-desce{0%{transform:translateY(0)}60%,100%{transform:translateY(560px)}}
.cmt .cmt-holo{animation:cmt-tremula 7s steps(1) infinite}
@keyframes cmt-tremula{0%,100%{opacity:1}91%{opacity:.94}92%{opacity:1}95%{opacity:.92;transform:translateX(1px)}96%{opacity:1;transform:none}}
.cmt .cmt-onda{animation:cmt-onda .7s ease-in-out infinite alternate}
@keyframes cmt-onda{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
.cmt .cmt-pisca-lento{animation:cmt-pisca 3.2s ease-in-out infinite}
.cmt .cmt-reprojeta{animation:cmt-reprojeta .5s ease-out forwards}
@keyframes cmt-reprojeta{0%{opacity:.9}100%{opacity:0}}
@media (prefers-reduced-motion: reduce){.cmt *{animation:none !important}}
`;
