// src/features/interamed/pages/InteraMedApp.tsx — casca do app (fundo, CSS e telas)
import { Route, Routes } from "react-router-dom";
import "../interamed.css";
import InteraMedHome from "./InteraMedHome";
import InteraMedAprazamento from "./InteraMedAprazamento";

export default function InteraMedApp() {
  return (
    <div className="interamed-app min-h-[100svh] bg-[#F5F5F7] text-black">
      <Routes>
        <Route index element={<InteraMedHome />} />
        <Route path="aprazamento" element={<InteraMedAprazamento />} />
      </Routes>
    </div>
  );
}
