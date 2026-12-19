import { FACE_RIG } from "./faceRig";

/** Formata número como float GLSL (sempre com ponto decimal). */
const f = (n: number) => {
  const s = n.toFixed(5);
  return s.includes(".") ? s : `${s}.0`;
};

export const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  // vUv com Y pra baixo (0 = topo da foto), igual às medidas do faceRig.
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Fragment shader do núcleo. Etapas, na ordem:
 *   1. Micro-movimento de cabeça (gira/sobe levemente em volta do pescoço).
 *   2. Glitch: algumas fatias horizontais deslocam em picos de voz.
 *   3. Deformação da boca (abre/fecha) e das pálpebras (piscar).
 *   4. Recorte do fundo pela cor (fundo cinza sem saturação some).
 *   5. Visual de holograma: monocromático ciano, scanlines, faixa de
 *      varredura, franja cromática e cintilação.
 */
export function criarFragmentShader(): string {
  const b = FACE_RIG.boca;
  const o = FACE_RIG.olhos;
  const p = FACE_RIG.protecao;
  const pv = FACE_RIG.pivoCabeca;

  return `
precision mediump float;
float hash(float n) { return fract(sin(n) * 43758.5453123); }
varying vec2 vUv;

uniform sampler2D uTex;
uniform float uTime;
uniform float uResY;       // altura do canvas em px (pras scanlines)
uniform float uOpen;       // 0..1 abertura da boca
uniform float uClose;      // 0..1 fechamento da boca
uniform float uWide;       // -1 (arredondada: o, u) .. 1 (esticada: i, e)
uniform float uBrow;       // 0..1 sobrancelhas levantando (ênfase)
uniform float uBlink;      // 0..1 pálpebra fechando
uniform float uLevel;      // 0..1 "energia" do holograma (estado + voz)
uniform float uAmp;        // 0..1 amplitude suavizada da voz
uniform float uGlitch;     // 0..1 intensidade de glitch
uniform float uSuccess;    // 0..1 pulso de sucesso
uniform float uHeadRot;    // radianos
uniform float uHeadY;      // deslocamento vertical (UV)
uniform float uBreath;     // ~0.99..1.01 zoom de respiração
uniform float uMotion;     // 1 normal, 0 = prefers-reduced-motion
uniform vec4 uHair;        // elipse do cabelo (cx, cy, rx, ry em UV); rx = 0 desliga
uniform vec2 uPx;          // 1 / tamanho da foto em px
uniform float uUsaAlfa;    // 1 = a imagem já vem recortada (PNG com transparência)
uniform vec4 uDedos;       // elipse da mão no teclado (cx, cy, rx, ry em UV); rx = 0 desliga
uniform float uDigita;     // 0..1 intensidade do movimento da mão
uniform vec4 uMaoB;        // pulso x, y (UV), giro máx (rad), largura do dedo (px) ou frequência do giro

// Cabelo flutuando: desloca a foto só dentro da elipse do cabelo. O topo solta
// mais que a raiz e a testa fica firme. Como o recorte (alfa) usa a mesma
// coordenada, o contorno do cabelo também ondula.
vec2 cabelo(vec2 s) {
  if (uHair.z <= 0.0) return s;
  vec2 q = (s - uHair.xy) / uHair.zw;
  float w = smoothstep(1.25, 0.35, length(q)) * smoothstep(0.75, -0.25, q.y);
  w *= 0.3 + 0.7 * smoothstep(0.3, -0.95, q.y);
  float t = uTime * uMotion;
  float ox = sin(t * 1.2 + s.y * 40.0 + s.x * 8.0) * 0.6 + sin(t * 2.1 + s.x * 30.0 - s.y * 18.0) * 0.4;
  float oy = sin(t * 0.9 + s.x * 26.0) * 0.5 + sin(t * 1.6 + s.y * 20.0) * 0.5;
  float sobe = 0.5 + 0.5 * sin(t * 0.8);
  vec2 px = vec2(ox * 10.0, oy * 4.5 + sobe * 11.0) * w;
  return s + px * uPx;
}

// Mãos vivas, com os dedos reais da foto. Dois modos:
//  - teclar/batucar (uMaoB.z = 0): cada faixa vertical da mão (um dedo, largura
//    uMaoB.w em px) desce e sobe com fase própria, como dedos batendo em teclas;
//  - girar (uMaoB.z > 0): a mão gira em volta do pulso (uMaoB.xy), pro aceno
//    e pro joinha balançarem. Fora da elipse da mão nada mexe.
vec2 dedos(vec2 s) {
  if (uDedos.z <= 0.0 || uDigita <= 0.0) return s;
  vec2 q = (s - uDedos.xy) / uDedos.zw;
  float w = smoothstep(1.15, 0.45, length(q)) * uDigita * uMotion;
  if (uMaoB.z > 0.0) {
    vec2 d = (s - uMaoB.xy) / uPx;              // em px, sem distorção
    float ang = uMaoB.z * sin(uTime * uMaoB.w) * w;
    float cs = cos(ang), sn = sin(ang);
    d = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs);
    return uMaoB.xy + d * uPx;
  }
  float dedo = floor(s.x / uPx.x / uMaoB.w);
  float fase = hash(dedo * 3.7) * 6.283;
  float bate = pow(max(0.0, sin(uTime * (10.0 + hash(dedo) * 5.0) + fase)), 3.0);
  return s - vec2(0.0, bate * uMaoB.w * 0.28 * uPx.y) * w;
}

float trecho(float y, float q0, float q1, float p0, float p1) {
  return p0 + (y - q0) / max(q1 - q0, 1e-5) * (p1 - p0);
}

// Dado um Y de SAÍDA, devolve de qual Y da foto original ler (boca).
float origemBoca(float y) {
  float p0 = ${f(b.baseNariz)};
  float p1 = ${f(b.topoDentes)};
  float p2 = ${f(b.fimDentesSup)};
  float p3 = ${f(b.inicioDentesInf)};
  float p4 = ${f(b.labioInfInterno)};
  float p5 = ${f(b.queixo)};
  float p6 = ${f(b.pescoco)};

  // lábio de cima desce ao fechar e sobe um pouco ao abrir
  float q1 = p1 + uClose * ${f(b.descidaLabio)} - uOpen * 0.003;
  float q2 = q1 + (p2 - p1) * (1.0 - 0.55 * uClose);
  float q3 = q2 + (p3 - p2) * (1.0 - 0.9 * uClose) + uOpen * ${f(b.aberturaMax)};
  float q4 = q3 + (p4 - p3) * (1.0 - 0.55 * uClose);
  float J = q4 - p4;           // quanto o queixo desceu (+) ou subiu (-)
  float q5 = p5 + J;

  if (y < p0 || y >= p6) return y;
  if (y < q1) return trecho(y, p0, q1, p0, p1);   // lábio de cima
  if (y < q2) return trecho(y, q1, q2, p1, p2);   // dentes de cima
  if (y < q3) return trecho(y, q2, q3, p2, p3);   // interior escuro
  if (y < q4) return trecho(y, q3, q4, p3, p4);   // dentes de baixo
  if (y < q5) return y - J;                       // lábio de baixo + queixo
  return trecho(y, q5, p6, p5, p6);               // pescoço absorve
}

// Sobrancelha sobe (ênfase no começo das palavras).
float origemSobrancelha(float y) {
  float b0 = 0.300;
  float b1 = 0.352;
  float b2 = ${f(o.sobrancelha + 0.006)};
  float q1 = b1 - uBrow * 0.009;
  if (y < b0 || y >= b2) return y;
  if (y < q1) return trecho(y, b0, q1, b0, b1);
  return trecho(y, q1, b2, b1, b2);
}

// Pálpebra de cima desce cobrindo o olho.
float origemOlho(float y) {
  float e0 = ${f(o.sobrancelha)};
  float e1 = ${f(o.palpebraSup)};
  float e2 = ${f(o.palpebraInf)};
  float q1 = e1 + uBlink * (e2 - 0.004 - e1);
  if (y < e0 || y >= e2) return y;
  if (y < q1) return trecho(y, e0, q1, e0, e1);
  return trecho(y, q1, e2, e1, e2);
}

// Opacidade de um ponto da FOTO ORIGINAL: o fundo cinza neutro some (sem
// saturação e claro); pele, cabelo e roupa ficam. Branco dos olhos e dentes
// são protegidos (senão sumiriam junto com o fundo). Como é calculado nas
// coordenadas originais, acompanha a boca deformada sozinho.
float chaveAlfa(vec2 s) {
  if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 0.0;
  if (uUsaAlfa > 0.5) return texture2D(uTex, s).a;
  vec3 c = texture2D(uTex, s).rgb;
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float sat = (mx - mn) / (mx + 1e-4);
  float lum = dot(c, vec3(0.3333));
  float a = max(smoothstep(0.16, 0.28, sat), smoothstep(0.60, 0.48, lum));
  float protOlhos = 1.0 - smoothstep(0.8, 1.0, length(vec2((s.x - 0.5) / ${f(p.olhosRx)}, (s.y - ${f(p.olhosY)}) / ${f(p.olhosRy)})));
  float protBoca = 1.0 - smoothstep(0.8, 1.0, length(vec2((s.x - ${f(b.centroX)}) / ${f(p.bocaRx)}, (s.y - ${f(p.bocaY)}) / ${f(p.bocaRy)})));
  return max(a, max(protOlhos, protBoca));
}

// Alfa SUAVIZADA: média de 9 amostras num raio pequeno. Isso tira o
// serrilhado das laterais (a borda deixa de cortar seco e vira um degradê),
// que é o "quebrado" que aparecia nos ombros e no contorno.
float alfaSuave(vec2 s) {
  float r = 0.0038;
  float a = chaveAlfa(s)
    + chaveAlfa(s + vec2(r, 0.0)) + chaveAlfa(s + vec2(-r, 0.0))
    + chaveAlfa(s + vec2(0.0, r)) + chaveAlfa(s + vec2(0.0, -r))
    + chaveAlfa(s + vec2(r, r) * 0.7) + chaveAlfa(s + vec2(-r, r) * 0.7)
    + chaveAlfa(s + vec2(r, -r) * 0.7) + chaveAlfa(s + vec2(-r, -r) * 0.7);
  return a / 9.0;
}

void main() {
  vec2 uv = vUv;

  // 1) micro-movimento: gira, respira (zoom) e flutua em volta do pescoço
  vec2 piv = vec2(${f(pv.x)}, ${f(pv.y)});
  vec2 d = uv - piv;
  d.x *= ${f(FACE_RIG.aspecto)};
  float cs = cos(-uHeadRot), sn = sin(-uHeadRot);
  d = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs);
  d /= uBreath; // respiração: zoom suave em volta do pivô
  d.x /= ${f(FACE_RIG.aspecto)};
  uv = piv + d;
  uv.y -= uHeadY;

  // 2) glitch em fatias horizontais
  float tq = floor(uTime * 24.0);
  float fatia = floor(uv.y * 60.0);
  if (hash(fatia + tq * 1.13) > 1.0 - uGlitch * 0.3 * uMotion) {
    uv.x += (hash(fatia * 1.7 + tq) - 0.5) * 0.035 * uGlitch;
  }

  // 3) deformações faciais
  // 3a) largura da boca (o/u estreita, i/e estica), só na faixa dos lábios
  float wyLabios = smoothstep(0.462, 0.482, uv.y) * (1.0 - smoothstep(0.528 + uOpen * ${f(b.aberturaMax)}, 0.55 + uOpen * ${f(b.aberturaMax)}, uv.y));
  float wxLabios = 1.0 - smoothstep(0.085, 0.14, abs(uv.x - ${f(b.centroX)}));
  float escalaX = 1.0 + 0.14 * uWide;
  uv.x = mix(uv.x, ${f(b.centroX)} + (uv.x - ${f(b.centroX)}) / escalaX, wyLabios * wxLabios);

  // 3b) abrir/fechar
  float wBoca =1.0 - smoothstep(${f(b.falloffInicio)}, ${f(b.falloffFim)}, abs(uv.x - ${f(b.centroX)}));
  float sy = mix(uv.y, origemBoca(uv.y), wBoca);
  float wOlho = max(
    1.0 - smoothstep(${f(o.meiaLargura)}, ${f(o.falloff)}, abs(uv.x - ${f(o.esquerdoX)})),
    1.0 - smoothstep(${f(o.meiaLargura)}, ${f(o.falloff)}, abs(uv.x - ${f(o.direitoX)}))
  );
  float wSobr = max(
    1.0 - smoothstep(0.05, 0.08, abs(uv.x - ${f(o.esquerdoX)})),
    1.0 - smoothstep(0.05, 0.08, abs(uv.x - ${f(o.direitoX)}))
  );
  sy = mix(sy, origemSobrancelha(sy), wSobr);
  sy = mix(sy, origemOlho(sy), wOlho);
  vec2 suv = dedos(cabelo(vec2(uv.x, sy)));

  // amostra com franja cromática: aumenta com a voz, o glitch e, de leve,
  // com a respiração (pra nunca ficar 100% estático)
  float respiro = (uBreath - 1.0) * 6.0; // ~-0.07..0.07
  float ca = (0.0012 + uAmp * 0.003 + uGlitch * 0.008 + abs(respiro) * 0.02) * uMotion;
  vec3 base = texture2D(uTex, suv).rgb;
  float r = texture2D(uTex, suv + vec2(ca, 0.0)).r;
  float bl = texture2D(uTex, suv - vec2(ca, 0.0)).b;

  // 4) recorte do fundo ANTI-SERRILHADO + contorno na borda macia
  float alpha = alfaSuave(suv);
  float borda = alpha * (1.0 - alpha) * 4.0; // pico exatamente na borda feathered
  // base da projeção: dissolve mais alto e mais suave na aura
  float baseProjecao = 1.0 - smoothstep(0.70, 1.02, vUv.y) * 0.95;

  // 5) holograma: gradiente azul profundo -> ciano -> quase branco
  float l = dot(base, vec3(0.299, 0.587, 0.114));
  l = pow(clamp(l * 1.1, 0.0, 1.0), 0.8);
  vec3 c0 = vec3(0.01, 0.09, 0.30);
  vec3 c1 = vec3(0.05, 0.50, 0.92);
  vec3 c2 = vec3(0.80, 0.98, 1.0);
  vec3 cor = l < 0.5 ? mix(c0, c1, l * 2.0) : mix(c1, c2, (l - 0.5) * 2.0);

  // shimmer de matiz com o tempo (vida sutil, nunca parado)
  cor.b += 0.04 * sin(uTime * 1.3 + vUv.y * 6.0) * uMotion;
  cor.g += 0.03 * sin(uTime * 0.9 - vUv.y * 4.0) * uMotion;

  cor += vec3(r - base.r, 0.0, bl - base.b) * 1.4; // franja ciano/rosa

  // contorno de luz macio, respirando
  float brilhoBorda = 0.75 + 0.35 * sin(uTime * 1.6) * uMotion;
  cor += vec3(0.5, 0.92, 1.0) * borda * (0.9 + uLevel * 0.9) * brilhoBorda;

  // traço dos cílios quando a pálpebra está fechando
  float linhaCilio = ${f(o.palpebraSup)} + uBlink * (${f(o.palpebraInf)} - 0.004 - ${f(o.palpebraSup)});
  float cilio = (1.0 - smoothstep(0.0, 0.0035, abs(uv.y - linhaCilio))) * wOlho * smoothstep(0.35, 0.8, uBlink);
  cor *= 1.0 - 0.55 * cilio;

  // DUAS camadas de scanline (fina rápida + grossa lenta) deslizando
  float linhasFinas = 0.86 + 0.14 * sin(vUv.y * uResY * 1.6 - uTime * 8.0 * uMotion);
  float linhasGrossas = 0.94 + 0.06 * sin(vUv.y * uResY * 0.4 + uTime * 2.0 * uMotion);
  cor *= linhasFinas * linhasGrossas;

  // faixa de varredura principal descendo (mais rápida com mais energia)
  float pos = fract(uTime * (0.14 + uLevel * 0.3) * max(uMotion, 0.0001)) * 1.3 - 0.15;
  float faixa = exp(-pow((vUv.y - pos) * 24.0, 2.0)) * uMotion;
  cor += vec3(0.5, 0.9, 1.0) * faixa * (0.25 + uLevel * 0.55);

  // linha de refresh fina e mais rápida (vida de "projeção ligada")
  float pos2 = fract(uTime * 0.5 * max(uMotion, 0.0001));
  float refresh = exp(-pow((vUv.y - pos2) * 90.0, 2.0)) * uMotion;
  cor += vec3(0.7, 0.95, 1.0) * refresh * 0.22;

  // cintilação irregular + queda ocasional
  float pisca = 0.94 + 0.06 * hash(floor(uTime * 18.0));
  if (hash(floor(uTime * 3.0) + 7.0) > 0.93) pisca *= 0.78;
  pisca = mix(1.0, pisca, uMotion);

  cor *= (0.95 + uLevel * 0.22 + uSuccess * 0.5) * pisca;
  float a = alpha * baseProjecao * (0.9 + 0.1 * uLevel) * pisca;

  gl_FragColor = vec4(cor * a, a); // alfa pré-multiplicado
}
`;
}
