import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  Beer,
  Coffee,
  CupSoda,
  Droplets,
  GlassWater,
  Hand,
  Minus,
  Plus,
  Popcorn,
  Scissors,
  Sparkles,
  SprayCan,
  Utensils,
  type LucideIcon,
} from "lucide-react";

/**
 * Demonstração do e.AI Barbeiro feita só com código (sem arquivo de vídeo).
 * Reproduz as telas do app dentro da moldura de celular e rola sozinha, como
 * se alguém estivesse usando o aparelho.
 *
 * Escala: a tela mede 30em de largura. O tamanho da fonte da raiz acompanha a
 * largura da moldura (unidade cqw), então tudo cresce e encolhe junto, do card
 * pequeno até a página de detalhe. Nomes e valores são fictícios.
 */

const COR = {
  tinta: "#0b0b0b",
  cartao: "#1a1a1a",
  osso: "#f3f0ea",
  brasa: "#f4511e",
  apagado: "#a39f98",
  borda: "rgba(255,255,255,0.1)",
  verde: "#4cc38a",
};

const FONTE_POSTER = '"Anton", "Impact", "Haettenschweiler", "Roboto Condensed", sans-serif-condensed, "Arial Narrow", sans-serif';
const FONTE_TEXTO = '"Space Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif';

const poster: CSSProperties = {
  fontFamily: FONTE_POSTER,
  textTransform: "uppercase",
  lineHeight: 0.9,
  fontWeight: 700,
  letterSpacing: "-0.005em",
};
const etiqueta: CSSProperties = {
  fontSize: "0.9em",
  fontWeight: 700,
  letterSpacing: "0.16em",
  textTransform: "uppercase",
};

/* ------------------------------------------------------------------ dados */

interface Item {
  nome: string;
  nota: string;
  preco: string;
  icone: LucideIcon;
  tom: string;
  qtd?: number;
}

const BEBIDAS: Item[] = [
  { nome: "Cerveja long neck", nota: "Trincando de gelada.", preco: "R$ 12,00", icone: Beer, tom: "#c98a1b", qtd: 2 },
  { nome: "Refrigerante lata", nota: "Cola, guaraná ou limão.", preco: "R$ 7,00", icone: CupSoda, tom: "#b23a2a" },
  { nome: "Água mineral", nota: "Com ou sem gás.", preco: "R$ 4,00", icone: GlassWater, tom: "#2f6f9e" },
  { nome: "Café expresso", nota: "Para acordar antes do corte.", preco: "R$ 6,00", icone: Coffee, tom: "#6b4a34" },
];
const PETISCOS: Item[] = [
  { nome: "Pururuca", nota: "Crocante, saindo na hora.", preco: "R$ 18,00", icone: Popcorn, tom: "#a8642a" },
  { nome: "Batata frita", nota: "Porção média com alecrim.", preco: "R$ 20,00", icone: Utensils, tom: "#9a7a1f" },
];
const CUIDADOS: Item[] = [
  { nome: "Massagem relaxante", nota: "15 minutos na cadeira.", preco: "R$ 40,00", icone: Hand, tom: "#5d4a8a", qtd: 1 },
  { nome: "Hidratação de barba", nota: "Óleo e toalha quente.", preco: "R$ 25,00", icone: Droplets, tom: "#2f7a72" },
];
const PRODUTOS: Item[] = [
  { nome: "Pomada modeladora", nota: "Fixação forte, efeito seco.", preco: "R$ 35,00", icone: SprayCan, tom: "#7a3a4a" },
  { nome: "Óleo para barba", nota: "Frasco de 30 ml.", preco: "R$ 28,00", icone: Droplets, tom: "#3d6a3a" },
];

const DIAS = [
  { rotulo: "Hoje", dia: "19", ativo: true },
  { rotulo: "Dom", dia: "20", apagado: true },
  { rotulo: "Seg", dia: "21" },
  { rotulo: "Ter", dia: "22" },
  { rotulo: "Qua", dia: "23" },
];
const HORARIOS: { titulo: string; horas: string[] }[] = [
  { titulo: "Manhã", horas: ["09:00", "09:30", "-10:00", "-10:30", "11:00", "11:30"] },
  { titulo: "Tarde", horas: ["13:00", "13:30", "14:00", "-14:30", "15:00", "15:30", "-16:00", "16:30", "17:00", "17:30"] },
  { titulo: "Noite", horas: ["-18:00", "18:30"] },
];
const HORA_ESCOLHIDA = "16:30";

const AGENDA = [
  { hora: "09:00", cliente: "Rafael M.", servico: "Corte + barba", extra: "2 cervejas", valor: "R$ 79" },
  { hora: "09:30", cliente: "Bruno T.", servico: "Corte", extra: "", valor: "R$ 35" },
  { hora: "11:00", cliente: "Caio S.", servico: "Barba", extra: "Café", valor: "R$ 31" },
  { hora: "13:00", cliente: "Lucas P.", servico: "Corte + barba", extra: "Massagem", valor: "R$ 95" },
  { hora: "14:00", cliente: "Diego A.", servico: "Corte", extra: "Pomada", valor: "R$ 70" },
  { hora: "16:30", cliente: "Igor F.", servico: "Corte", extra: "", valor: "R$ 35" },
];

/* ---------------------------------------------------------------- roteiro */

/** Cada passo: qual cena aparece, quanto ela rolou (em), onde está o dedo e por quanto tempo. */
interface Passo {
  cena: number;
  y: number;
  dedo: [number, number] | null;
  toque?: boolean;
  ms: number;
}

const ROTEIRO: Passo[] = [
  { cena: 0, y: 0, dedo: null, ms: 1600 },
  { cena: 0, y: 0, dedo: [19.4, 38.2], ms: 900 },
  { cena: 0, y: 0, dedo: [19.4, 38.2], toque: true, ms: 1500 },
  { cena: 1, y: 0, dedo: null, ms: 2000 },
  { cena: 1, y: 0, dedo: [16, 46], ms: 500 },
  { cena: 1, y: -21, dedo: [16, 25], ms: 2300 },
  { cena: 1, y: -40, dedo: [16, 20], ms: 2300 },
  { cena: 2, y: 0, dedo: null, ms: 2400 },
  { cena: 2, y: 0, dedo: [16, 46], ms: 500 },
  { cena: 2, y: -15, dedo: [16, 28], ms: 2600 },
  { cena: 3, y: 0, dedo: null, ms: 2200 },
  { cena: 3, y: 0, dedo: [16, 46], ms: 500 },
  { cena: 3, y: -9, dedo: [16, 34], ms: 2800 },
];

const LEGENDAS = [
  "O cliente marca sozinho",
  "Cardápio da casa no mesmo pedido",
  "Catálogo do jeito de cada barbearia",
  "O barbeiro vê o dia e o caixa",
];

/* ------------------------------------------------------------ peças de UI */

const Contador = ({ qtd = 0 }: { qtd?: number }) =>
  qtd === 0 ? (
    <span
      style={{ width: "3.4em", height: "3.4em", borderRadius: "999px", background: COR.osso, color: COR.tinta, display: "grid", placeItems: "center", flexShrink: 0 }}
    >
      <Plus style={{ width: "1.6em", height: "1.6em" }} />
    </span>
  ) : (
    <span
      style={{ display: "flex", alignItems: "center", gap: "0.3em", borderRadius: "999px", background: COR.brasa, color: COR.tinta, padding: "0.3em", flexShrink: 0 }}
    >
      <span style={{ width: "2.6em", height: "2.6em", borderRadius: "999px", background: "rgba(0,0,0,0.12)", display: "grid", placeItems: "center" }}>
        <Minus style={{ width: "1.3em", height: "1.3em" }} />
      </span>
      <span style={{ ...poster, fontSize: "1.7em", width: "1em", textAlign: "center" }}>{qtd}</span>
      <span style={{ width: "2.6em", height: "2.6em", borderRadius: "999px", background: "rgba(0,0,0,0.12)", display: "grid", placeItems: "center" }}>
        <Plus style={{ width: "1.3em", height: "1.3em" }} />
      </span>
    </span>
  );

const Miniatura = ({ icone: Icone, tom, grande = false }: { icone: LucideIcon; tom: string; grande?: boolean }) => (
  <span
    style={{
      width: grande ? "100%" : "4.4em",
      height: grande ? "100%" : "4.4em",
      borderRadius: grande ? 0 : "1.2em",
      background: `radial-gradient(120% 120% at 20% 10%, ${tom} 0%, #151515 78%)`,
      display: "grid",
      placeItems: grande ? "start end" : "center",
      padding: grande ? "1.6em" : 0,
      boxSizing: "border-box",
      flexShrink: 0,
      color: "rgba(255,255,255,0.85)",
    }}
  >
    <Icone style={{ width: grande ? "7em" : "2em", height: grande ? "7em" : "2em", opacity: grande ? 0.55 : 1 }} strokeWidth={grande ? 1 : 1.6} />
  </span>
);

const Linha = ({ item }: { item: Item }) => (
  <li style={{ display: "flex", alignItems: "center", gap: "1.2em", borderBottom: `1px solid ${COR.borda}`, padding: "1em 0" }}>
    <Miniatura icone={item.icone} tom={item.tom} />
    <span style={{ minWidth: 0, flex: 1 }}>
      <span style={{ display: "block", fontSize: "1.25em", fontWeight: 700, lineHeight: 1.15 }}>{item.nome}</span>
      <span style={{ display: "block", fontSize: "0.95em", color: COR.apagado, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.nota}</span>
      <span style={{ display: "block", fontSize: "1.1em", fontWeight: 700, color: COR.brasa, paddingTop: "0.15em" }}>{item.preco}</span>
    </span>
    <Contador qtd={item.qtd} />
  </li>
);

const Secao = ({ titulo, itens }: { titulo: string; itens: Item[] }) => (
  <section style={{ paddingTop: "2em" }}>
    <h3 style={{ ...poster, fontSize: "2.5em", paddingBottom: "0.2em" }}>{titulo}</h3>
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {itens.map((item) => (
        <Linha key={item.nome} item={item} />
      ))}
    </ul>
  </section>
);

const Destaque = ({ nome, nota, preco, icone, tom, selo }: { nome: string; nota: string; preco: string; icone: LucideIcon; tom: string; selo: string }) => (
  <article
    style={{ position: "relative", height: "21em", borderRadius: "2.2em", overflow: "hidden", border: `1px solid ${COR.borda}`, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "1.6em" }}
  >
    <span style={{ position: "absolute", inset: 0 }}>
      <Miniatura icone={icone} tom={tom} grande />
    </span>
    <span style={{ position: "absolute", inset: 0, background: `linear-gradient(to top, ${COR.tinta} 5%, rgba(11,11,11,0.5) 55%, transparent)` }} />
    <span
      style={{ ...etiqueta, position: "absolute", left: "1.3em", top: "1.3em", display: "flex", alignItems: "center", gap: "0.4em", borderRadius: "999px", background: COR.osso, color: COR.tinta, padding: "0.5em 1em" }}
    >
      <Sparkles style={{ width: "1.1em", height: "1.1em" }} /> {selo}
    </span>
    <span style={{ position: "relative" }}>
      <span style={{ ...poster, display: "block", fontSize: "3.3em" }}>{nome}</span>
      <span style={{ display: "block", fontSize: "1.1em", color: "rgba(243,240,234,0.75)", paddingTop: "0.3em" }}>{nota}</span>
      <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "0.8em" }}>
        <span style={{ ...poster, fontSize: "2em", color: COR.brasa }}>{preco}</span>
        <Contador qtd={1} />
      </span>
    </span>
  </article>
);

const Cabecalho = ({ passo, titulo, sub }: { passo: string; titulo: string; sub?: string }) => (
  <header style={{ paddingBottom: "1.4em" }}>
    <span style={{ ...etiqueta, display: "flex", justifyContent: "space-between", color: COR.apagado, paddingBottom: "1em" }}>
      <span style={{ color: COR.osso }}>e.AI Barbeiro</span>
      <span>{passo}</span>
    </span>
    <h2 style={{ ...poster, fontSize: "4.2em", margin: 0 }}>{titulo}</h2>
    {sub && <p style={{ fontSize: "1.1em", color: COR.apagado, margin: 0, paddingTop: "0.5em", lineHeight: 1.35 }}>{sub}</p>}
  </header>
);

const Categorias = ({ nomes }: { nomes: string[] }) => (
  <div style={{ display: "flex", gap: "0.6em", paddingBottom: "1.4em" }}>
    {nomes.map((nome, i) => (
      <span
        key={nome}
        style={{ ...etiqueta, borderRadius: "999px", padding: "0.7em 1.1em", background: i === 0 ? COR.brasa : COR.cartao, color: i === 0 ? COR.tinta : COR.osso, border: `1px solid ${i === 0 ? COR.brasa : COR.borda}` }}
      >
        {nome}
      </span>
    ))}
  </div>
);

/* ------------------------------------------------------------------ cenas */

const CenaHorario = ({ tocado }: { tocado: boolean }) => (
  <>
    <Cabecalho passo="Passo 3 de 4" titulo="Que horas?" />
    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "0.6em", paddingBottom: "1.6em" }}>
      {DIAS.map((d) => (
        <span
          key={d.dia}
          style={{ borderRadius: "1.2em", padding: "0.8em 0", textAlign: "center", background: d.ativo ? COR.brasa : COR.cartao, color: d.ativo ? COR.tinta : COR.osso, opacity: d.apagado ? 0.35 : 1 }}
        >
          <span style={{ ...etiqueta, display: "block", fontSize: "0.75em" }}>{d.rotulo}</span>
          <span style={{ ...poster, display: "block", fontSize: "2.4em", paddingTop: "0.15em" }}>{d.dia}</span>
        </span>
      ))}
    </div>
    {HORARIOS.map((bloco) => (
      <div key={bloco.titulo} style={{ paddingBottom: "1.2em" }}>
        <span style={{ ...etiqueta, display: "block", color: COR.apagado, fontSize: "0.8em", paddingBottom: "0.7em" }}>{bloco.titulo}</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.6em" }}>
          {bloco.horas.map((h) => {
            const ocupado = h.startsWith("-");
            const hora = ocupado ? h.slice(1) : h;
            const escolhido = tocado && hora === HORA_ESCOLHIDA;
            return (
              <span
                key={hora}
                style={{
                  borderRadius: "999px",
                  padding: "0.75em 0",
                  textAlign: "center",
                  fontSize: "1.05em",
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  border: `1px solid ${escolhido ? COR.brasa : COR.borda}`,
                  background: escolhido ? COR.brasa : "transparent",
                  color: escolhido ? COR.tinta : COR.osso,
                  opacity: ocupado ? 0.3 : 1,
                  textDecoration: ocupado ? "line-through" : "none",
                  transition: "background 0.25s, color 0.25s, border-color 0.25s",
                }}
              >
                {hora}
              </span>
            );
          })}
        </div>
      </div>
    ))}
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `1px solid ${COR.borda}`, paddingTop: "1.2em", marginTop: "0.4em", opacity: tocado ? 1 : 0.35, transition: "opacity 0.3s" }}
    >
      <span>
        <span style={{ ...poster, display: "block", fontSize: "2.2em" }}>{tocado ? HORA_ESCOLHIDA : "--:--"}</span>
        <span style={{ fontSize: "0.9em", color: COR.apagado }}>sábado, 19 de dezembro</span>
      </span>
      <span style={{ ...etiqueta, borderRadius: "999px", background: COR.brasa, color: COR.tinta, padding: "1.1em 1.6em" }}>Continuar</span>
    </div>
  </>
);

const CenaCardapio = () => (
  <>
    <Cabecalho passo="Passo 4 de 4" titulo="Pede algo?" sub="Já fica separado para a hora do seu corte." />
    <Categorias nomes={["Bebidas", "Petiscos"]} />
    <Destaque nome="Copão da casa" nota="Gelo, limão e a mistura secreta do barbeiro." preco="R$ 25,00" icone={Beer} tom="#b8651a" selo="Da casa" />
    <Secao titulo="Bebidas" itens={BEBIDAS} />
    <Secao titulo="Petiscos" itens={PETISCOS} />
  </>
);

const CenaPersonalizado = () => (
  <>
    <Cabecalho passo="Outra barbearia" titulo="Seu catálogo" sub="Não vende bebida? O dono troca as categorias e os itens pelo que a casa oferece." />
    <Categorias nomes={["Cuidados", "Produtos"]} />
    <Secao titulo="Cuidados" itens={CUIDADOS} />
    <Secao titulo="Produtos" itens={PRODUTOS} />
    <p
      style={{ margin: "1.6em 0 0", borderRadius: "1.4em", border: `1px dashed ${COR.brasa}`, color: COR.osso, padding: "1.1em 1.2em", fontSize: "1.05em", lineHeight: 1.35 }}
    >
      <strong style={{ color: COR.brasa }}>100% personalizável.</strong> Drinks, massagem, produtos ou o que a sua barbearia vender.
    </p>
  </>
);

const CenaBarbeiro = () => (
  <>
    <Cabecalho passo="Barbeiro" titulo="Hoje" sub="Sábado, 19 de dezembro" />
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8em", paddingBottom: "1.4em" }}>
      {[
        { rotulo: "Clientes", valor: "6" },
        { rotulo: "No caixa", valor: "R$ 345", cor: COR.verde },
      ].map((c) => (
        <span key={c.rotulo} style={{ borderRadius: "1.4em", background: COR.cartao, border: `1px solid ${COR.borda}`, padding: "1.1em 1.2em" }}>
          <span style={{ ...etiqueta, display: "block", fontSize: "0.75em", color: COR.apagado }}>{c.rotulo}</span>
          <span style={{ ...poster, display: "block", fontSize: "2.8em", paddingTop: "0.2em", color: c.cor ?? COR.osso }}>{c.valor}</span>
        </span>
      ))}
    </div>
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {AGENDA.map((a) => (
        <li key={a.hora} style={{ display: "flex", gap: "1em", borderBottom: `1px solid ${COR.borda}`, padding: "1.1em 0" }}>
          <span style={{ ...poster, fontSize: "1.9em", width: "2.5em", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{a.hora}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: "1.25em", fontWeight: 700, lineHeight: 1.15 }}>{a.cliente}</span>
            <span style={{ display: "flex", alignItems: "center", gap: "0.4em", fontSize: "0.95em", color: COR.apagado }}>
              <Scissors style={{ width: "1em", height: "1em" }} /> {a.servico}
            </span>
            {a.extra && (
              <span style={{ ...etiqueta, display: "inline-block", fontSize: "0.7em", marginTop: "0.5em", borderRadius: "999px", background: "rgba(244,81,30,0.16)", color: COR.brasa, padding: "0.4em 0.8em" }}>
                + {a.extra}
              </span>
            )}
          </span>
          <span style={{ fontSize: "1.15em", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{a.valor}</span>
        </li>
      ))}
    </ul>
  </>
);

/* ------------------------------------------------------------- componente */

export const BarbeiroDemo = () => {
  const raiz = useRef<HTMLDivElement>(null);
  const [indice, setIndice] = useState(0);
  const [visivel, setVisivel] = useState(false);

  // Só roda enquanto a moldura está na tela (economiza bateria no celular).
  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisivel(true);
      return;
    }
    const obs = new IntersectionObserver(([entrada]) => setVisivel(entrada.isIntersecting), { threshold: 0.2 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!visivel) return;
    const id = window.setTimeout(() => setIndice((i) => (i + 1) % ROTEIRO.length), ROTEIRO[indice].ms);
    return () => window.clearTimeout(id);
  }, [indice, visivel]);

  const passo = ROTEIRO[indice];
  // Cada cena guarda a própria rolagem: ao sair, volta ao topo sem ser vista.
  const rolagem = (cena: number) => (passo.cena === cena ? passo.y : 0);
  const cenas: ReactNode[] = [
    <CenaHorario key="horario" tocado={passo.cena === 0 && !!passo.toque} />,
    <CenaCardapio key="cardapio" />,
    <CenaPersonalizado key="personalizado" />,
    <CenaBarbeiro key="barbeiro" />,
  ];

  return (
    <div
      ref={raiz}
      role="img"
      aria-label="Demonstração do e.AI Barbeiro: o cliente escolhe o horário, pede itens do cardápio da casa, o catálogo muda conforme a barbearia e o barbeiro acompanha a agenda e o caixa do dia."
      style={{ position: "absolute", inset: 0, containerType: "inline-size", background: COR.tinta, color: COR.osso, overflow: "hidden" }}
    >
      <div aria-hidden style={{ position: "absolute", inset: 0, fontSize: "calc(100cqw / 30)", fontFamily: FONTE_TEXTO }}>
        {cenas.map((cena, i) => (
          <div
            key={i}
            style={{ position: "absolute", inset: 0, opacity: passo.cena === i ? 1 : 0, transition: "opacity 0.55s ease", overflow: "hidden" }}
          >
            <div
              style={{
                padding: "7.5em 1.8em 9em",
                transform: `translateY(${rolagem(i)}em)`,
                transition: passo.cena === i ? "transform 1.9s cubic-bezier(0.22, 0.7, 0.2, 1)" : "transform 0s 0.6s",
                willChange: "transform",
              }}
            >
              {cena}
            </div>
          </div>
        ))}

        {/* Faixa de cima, para o conteúdo sumir atrás da ilha do iPhone */}
        <span style={{ position: "absolute", insetInline: 0, top: 0, height: "6em", background: `linear-gradient(${COR.tinta} 60%, transparent)` }} />

        {/* Legenda da cena */}
        <span style={{ position: "absolute", insetInline: 0, bottom: 0, padding: "5em 1.4em 2.2em", background: `linear-gradient(transparent, ${COR.tinta} 55%)`, display: "flex", justifyContent: "center" }}>
          <span
            key={passo.cena}
            style={{ borderRadius: "999px", background: COR.osso, color: COR.tinta, padding: "0.75em 1.3em", fontSize: "1.05em", fontWeight: 700, textAlign: "center", lineHeight: 1.2, animation: "barbeiro-legenda 0.5s ease both" }}
          >
            {LEGENDAS[passo.cena]}
          </span>
        </span>

        {/* Dedo */}
        <span
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "3.6em",
            height: "3.6em",
            marginLeft: "-1.8em",
            marginTop: "-1.8em",
            borderRadius: "999px",
            background: "rgba(255,255,255,0.28)",
            border: "1px solid rgba(255,255,255,0.55)",
            boxShadow: "0 0 0 0.5em rgba(255,255,255,0.08)",
            transform: `translate(${passo.dedo ? passo.dedo[0] : 16}em, ${passo.dedo ? passo.dedo[1] : 46}em) scale(${passo.toque ? 0.7 : 1})`,
            opacity: passo.dedo ? 1 : 0,
            transition: "transform 1.9s cubic-bezier(0.22, 0.7, 0.2, 1), opacity 0.35s ease",
            pointerEvents: "none",
          }}
        />
      </div>
      <style>{"@keyframes barbeiro-legenda{from{opacity:0;transform:translateY(0.6em)}to{opacity:1;transform:none}}"}</style>
    </div>
  );
};
