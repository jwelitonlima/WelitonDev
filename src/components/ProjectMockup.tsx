import { TabletMockup } from "./TabletMockup";
import { PhoneFrame } from "./PhoneFrame";
import { BarbeiroDemo } from "./barbeiro/BarbeiroDemo";
import { Project } from "@/data/projects";

interface ProjectMockupProps {
  project: Project;
  isDetail?: boolean;
}

export const ProjectMockup = ({ project, isDetail = false }: ProjectMockupProps) => {
  const isDesktop = project.deviceType === "desktop";

  // 1. FreteAI (Notebook com vídeo)
  if (project.slug === "frete-ai" && project.videoUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center overflow-hidden">
        <div className="w-full max-w-[120%] scale-[0.75] sm:scale-[0.85] origin-center">
          <TabletMockup
            videoUrl={project.videoUrl}
            urlText="https://weliton-dev.vercel.app/project/frete-ai"
          />
        </div>
      </div>
    );
  }

  // 2. Celular (InteraMed): mesmo PhoneFrame do card
  if (project.deviceType === "mobile" && project.videoUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center py-4">
        <PhoneFrame
          videoUrl={project.videoUrl}
          isDetail={isDetail}
          className="h-full max-h-[640px]"
        />
      </div>
    );
  }

  // 2b. Celular com demonstração em código (e.AI Barbeiro): mesma moldura, sem arquivo de vídeo
  if (project.deviceType === "mobile" && project.demoAnimada === "barbeiro") {
    return (
      <div className="w-full h-full flex items-center justify-center py-4">
        <PhoneFrame isDetail={isDetail} className={isDetail ? "h-[640px] max-h-[70vh]" : "h-full max-h-[640px]"}>
          <BarbeiroDemo />
        </PhoneFrame>
      </div>
    );
  }

  // 3. Delivery Insights (Vídeo Desktop)
  if (isDesktop && project.videoUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center overflow-hidden">
        <div className="w-full max-w-5xl flex flex-col items-center justify-end scale-[0.75] sm:scale-[0.85] origin-center">
          <div className="relative w-full aspect-video bg-[#1a1a1a] rounded-t-2xl p-[14px] pb-[20px] shadow-2xl border-[2px] border-gray-700">
            <div className="relative w-full h-full bg-black rounded-lg overflow-hidden">
              <div className="absolute top-2 inset-x-0 h-3 flex justify-center z-20">
                <div className="w-3 h-3 bg-[#111] rounded-full border border-gray-800 shadow-inner" />
              </div>
              <video
                src={project.videoUrl}
                autoPlay
                muted={!isDetail}
                loop
                controls={isDetail}
                playsInline
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 pointer-events-none" />
            </div>
          </div>
          <div className="relative w-[112%] h-5 sm:h-6 bg-gradient-to-b from-gray-400 to-gray-600 rounded-b-2xl shadow-[0_15px_30px_rgba(0,0,0,0.4)]">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-1.5 bg-gray-700 rounded-b-md" />
          </div>
        </div>
      </div>
    );
  }

  // 4. Fallback (Imagem Estática)
  return (
    <div className="w-full h-full flex items-center justify-center p-4">
      <img
        src={project.image}
        alt={project.title}
        className="w-full h-auto max-h-full object-contain drop-shadow-2xl rounded-lg"
      />
    </div>
  );
};