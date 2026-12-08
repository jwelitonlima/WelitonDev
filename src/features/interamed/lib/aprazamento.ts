// src/features/interamed/lib/aprazamento.ts

// Horários de passagem de plantão típicos (ex: 07h e 19h)
const HORARIOS_PLANTAO = [7, 19];
const MARGEM_SEGURANCA = 1; // 1 hora antes e depois do plantão

export type HorarioSugerido = {
  hora: string;
  horaNumero: number;
  alerta?: string;
};

export function gerarSugestaoAprazamento(
  frequenciaHoras: number,
  medicamentoNome: string = "",
  observacao?: string, 
  horaInicioSugerida: number = 8
): HorarioSugerido[] {
  const sugestoes: HorarioSugerido[] = [];
  // Frequência inválida (0, negativa, NaN) travava o loop.
  if (!Number.isFinite(frequenciaHoras) || frequenciaHoras <= 0) return sugestoes;
  const totalDoses = Math.ceil(24 / frequenciaHoras);
  const ocupadas = new Set<number>();

  const isDiuretico =
    medicamentoNome.toLowerCase().includes("furosemida") ||
    !!observacao?.toLowerCase().includes("diurético");

  for (let i = 0; i < totalDoses; i++) {
    const horaOriginal = (horaInicioSugerida + i * frequenciaHoras) % 24;
    let horaAtual = horaOriginal;
    let alerta: string | undefined;

    // REGRA 1: Diurético à noite. Não movemos a dose (mover para 08h juntava doses
    // e fazia a dose sumir da lista); só sinalizamos para revisão com o prescritor.
    if (isDiuretico && (horaAtual >= 20 || horaAtual < 6)) {
      alerta = "Dose noturna: revisar";
    }

    // REGRA 2: Evitar passagem de plantão (com margem de segurança)
    const conflitoPlantao = HORARIOS_PLANTAO.find(
      p => Math.abs(horaAtual - p) <= MARGEM_SEGURANCA
    );

    if (conflitoPlantao !== undefined && !alerta) {
      const deslocada = (horaAtual + MARGEM_SEGURANCA + 1) % 24;
      if (!ocupadas.has(deslocada)) {
        alerta = "Perto do plantão";
        horaAtual = deslocada;
      } else {
        alerta = "Perto do plantão: revisar";
      }
    }

    // Nunca descartar uma dose: se colidir, mantém o horário original e avisa.
    if (ocupadas.has(horaAtual)) {
      horaAtual = horaOriginal;
      alerta = "Conflito de horário: revisar";
    }
    ocupadas.add(horaAtual);

    sugestoes.push({
      hora: `${String(horaAtual).padStart(2, "0")}:00`,
      horaNumero: horaAtual,
      alerta,
    });
  }

  return sugestoes.sort((a, b) => a.horaNumero - b.horaNumero);
}
