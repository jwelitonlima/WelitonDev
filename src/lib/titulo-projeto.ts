/**
 * Separa o título de um projeto em nome e complemento, para o card mostrar o
 * nome em destaque e o resto mais leve. Ex.: "FreteAI: Agente de IA para Fretes"
 * vira ["FreteAI", "Agente de IA para Fretes"]. Sem separador, devolve só o nome.
 */
export function partesDoTitulo(titulo: string): [string, string] {
  const corte = titulo.match(/^(.{2,28}?)(?::\s+|,\s+)(.+)$/);
  return corte ? [corte[1], corte[2]] : [titulo, ""];
}
