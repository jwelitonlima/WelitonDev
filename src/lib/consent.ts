// Consentimento de cookies/rastreamento (LGPD, art. 7º I e 8º; Guia de Cookies da ANPD).
// Nada de analytics roda antes do "aceitar". A escolha fica no navegador (armazenamento local).
export type Consentimento = "aceito" | "recusado";

const CHAVE = "consentimento_cookies";
const EVENTO = "consentimento-alterado";

export function lerConsentimento(): Consentimento | null {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === "aceito" || v === "recusado" ? v : null;
  } catch {
    return null;
  }
}

export function salvarConsentimento(valor: Consentimento) {
  try { localStorage.setItem(CHAVE, valor); } catch { /* navegador bloqueou: vale só nesta visita */ }
  if (valor === "recusado") limparRastros();
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: valor }));
}

export function aoMudarConsentimento(fn: (v: Consentimento) => void) {
  const h = (e: Event) => fn((e as CustomEvent<Consentimento>).detail);
  window.addEventListener(EVENTO, h);
  return () => window.removeEventListener(EVENTO, h);
}

/** Apaga os identificadores do M.A.X. guardados neste navegador. */
function limparRastros() {
  try {
    ["espian_vid", "espian_sid", "espian_sid_at"].forEach((k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); });
  } catch { /* nada a limpar */ }
}

/** Reabre o banner (link "Preferências de cookies" no rodapé). */
export function reabrirBanner() {
  try { localStorage.removeItem(CHAVE); } catch { /* ignora */ }
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: null }));
}
