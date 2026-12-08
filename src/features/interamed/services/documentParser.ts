// src/features/interamed/services/documentParser.ts
// PDF com texto: lê no próprio navegador. PDF escaneado ou foto: reduz para 1200 px e manda para a IA (Groq).
import { encontrarMedicamentos } from "../lib/meds";
import { lerReceitaComIA } from "./api";

// Casa medicamentos por palavra inteira (antes, "de" ou "a" viravam Dexametasona/Amiodarona).
function extrairMedicamentosEstritos(listaBruta: string[]): string[] {
  return Array.from(new Set(listaBruta.flatMap((item) => encontrarMedicamentos(item))));
}

function canvasToBase64(canvas: HTMLCanvasElement): string {
  const MAX_WIDTH = 1200;
  let width = canvas.width;
  let height = canvas.height;
  if (width > MAX_WIDTH) {
    height = Math.round((height * MAX_WIDTH) / width);
    width = MAX_WIDTH;
  }
  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = width;
  tempCanvas.height = height;
  tempCanvas.getContext("2d")?.drawImage(canvas, 0, 0, width, height);
  return tempCanvas.toDataURL("image/jpeg", 0.8).split(",")[1] ?? "";
}

// Desenha a foto num canvas e reaproveita o canvasToBase64 (máx. 1200 px, JPEG 0,8).
async function imagemParaBase64Reduzida(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Não foi possível abrir a imagem."));
      el.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d")?.drawImage(img, 0, 0);
    return canvasToBase64(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// O PDF.js é pesado: só é baixado quando alguém envia um PDF
async function carregarPdfJs() {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  return pdfjsLib;
}

export async function processarDocumento(file: File): Promise<string[]> {
  if (file.type === "application/pdf") {
    const pdfjsLib = await carregarPdfJs();
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;

    let textoNativoCompleto = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      textoNativoCompleto += textContent.items.map((item) => ("str" in item ? item.str : "")).join(" ") + " ";
    }

    const nativosEncontrados = extrairMedicamentosEstritos([textoNativoCompleto]);
    if (nativosEncontrados.length >= 15) return nativosEncontrados;

    const todosEncontrados = new Set<string>(nativosEncontrados);
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) continue;
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      await page.render({ canvasContext: context, viewport, canvas }).promise;

      const resultado = await lerReceitaComIA(canvasToBase64(canvas), "image/jpeg");
      if (resultado.status === "erro") continue;
      extrairMedicamentosEstritos(resultado.medicamentos || []).forEach((m) => todosEncontrados.add(m));
    }

    if (todosEncontrados.size === 0) throw new Error("Nenhum medicamento encontrado.");
    return Array.from(todosEncontrados);
  }

  // Imagem direta: reduz para no máximo 1200 px antes de enviar
  const resultado = await lerReceitaComIA(await imagemParaBase64Reduzida(file), "image/jpeg");
  if (resultado.status === "erro") throw new Error(resultado.mensagem);

  const encontrados = extrairMedicamentosEstritos(resultado.medicamentos || []);
  if (encontrados.length === 0) {
    throw new Error("A imagem não possui medicamentos cadastrados na nossa base local.");
  }
  return encontrados;
}
