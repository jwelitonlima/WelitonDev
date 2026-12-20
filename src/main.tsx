// src/main.tsx — ponto de entrada. O rastreador do M.A.X. inicia antes do React montar a tela.
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initEspian } from "./lib/espian";
import { aoMudarConsentimento, lerConsentimento } from "./lib/consent";

// O M.A.X. (rastreador de visitas) só liga depois do aceite de cookies (LGPD).
if (lerConsentimento() === "aceito") initEspian();
aoMudarConsentimento((v) => { if (v === "aceito") initEspian(); });

createRoot(document.getElementById("root")!).render(<App />);
