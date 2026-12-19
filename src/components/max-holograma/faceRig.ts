/**
 * "Rig" facial do M.A.X.: onde fica cada parte do rosto NA FOTO de
 * referência (src/assets/max-avatar-REFERENCIA.jpg), em coordenadas UV
 * (0 = topo/esquerda, 1 = base/direita).
 *
 * É o ÚNICO lugar que precisa mudar se você trocar a foto. Os valores foram
 * medidos na imagem atual (768x1024) com uma grade sobreposta.
 *
 * Como o rosto "fala": o shader não desenha uma boca por cima da foto. Ele
 * DEFORMA a própria foto, linha a linha, na região da boca:
 *   - abrir: a faixa escura entre os dentes estica e o queixo inteiro desce;
 *   - fechar: o lábio de cima desce, os dentes comprimem e o queixo sobe;
 *   - o pescoço absorve a diferença, então nada "rasga".
 * O mesmo truque fecha as pálpebras pra piscar.
 */
export const FACE_RIG = {
  /** largura / altura da foto (precisa bater com o card, que é 3:4). */
  aspecto: 768 / 1024,

  boca: {
    centroX: 0.501,
    /** até essa distância do centro (em X) a deformação é total... */
    falloffInicio: 0.075,
    /** ...e daqui pra fora ela some (bochechas/mandíbula esticam suave). */
    falloffFim: 0.16,

    // Pontos de controle verticais (de cima pra baixo):
    baseNariz: 0.47, // acima disso nada mexe
    topoDentes: 0.491, // borda interna do lábio de cima
    fimDentesSup: 0.501, // base dos dentes de cima
    inicioDentesInf: 0.51, // topo dos dentes de baixo
    labioInfInterno: 0.517, // borda interna do lábio de baixo
    queixo: 0.585, // ponta do queixo
    pescoco: 0.7, // abaixo disso nada mexe (o pescoço absorve o movimento)

    /** quanto a boca abre no máximo (em fração da altura da foto). */
    aberturaMax: 0.032,
    /** quanto o lábio de cima desce quando a boca fecha. */
    descidaLabio: 0.004,
  },

  olhos: {
    esquerdoX: 0.43,
    direitoX: 0.572,
    meiaLargura: 0.03,
    falloff: 0.05,
    /** pele entre a sobrancelha e o olho (vira a pálpebra fechada). */
    sobrancelha: 0.366,
    palpebraSup: 0.38,
    palpebraInf: 0.403,
  },

  /**
   * Regiões claras e sem cor (branco dos olhos e dentes) que o recorte de
   * fundo por cor apagaria por engano. Aqui elas ficam sempre opacas.
   */
  protecao: {
    olhosY: 0.392,
    olhosRx: 0.15,
    olhosRy: 0.03,
    bocaY: 0.505,
    bocaRx: 0.075,
    bocaRy: 0.03,
  },

  /** ponto de giro da cabeça (base do pescoço) pros micro-movimentos. */
  pivoCabeca: { x: 0.5, y: 0.78 },
} as const;
