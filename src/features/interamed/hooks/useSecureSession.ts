// src/features/interamed/hooks/useSecureSession.ts
// Após 15 minutos sem uso, apaga a lista de remédios da sessão e recarrega a tela (qualquer rota do app).
import { useEffect } from "react";

const SESSION_TIMEOUT_MS = 15 * 60 * 1000;

export function useSecureSession() {
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        sessionStorage.removeItem("interamed-selected");
        sessionStorage.removeItem("interamed-query");
        window.location.reload();
      }, SESSION_TIMEOUT_MS);
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((event) => document.addEventListener(event, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      events.forEach((event) => document.removeEventListener(event, resetTimer));
    };
  }, []);
}
