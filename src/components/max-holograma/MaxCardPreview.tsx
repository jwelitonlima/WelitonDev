import { MAX_HERO } from "./assets";

/**
 * Miniatura do M.A.X. para os cards do catálogo: só o poster (WebP com transparência) sobre um brilho suave.
 * Leve de propósito: o vídeo em WebGL fica para o Hero e para a página do M.A.X.
 */
export function MaxCardPreview() {
  return (
    <div className="relative flex h-full w-full items-end justify-center overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(60% 55% at 50% 48%, hsl(var(--primary) / 0.20), transparent 70%)" }}
      />
      <picture className="relative flex h-full w-full items-end justify-center">
        <source media="(max-width: 767px)" srcSet={MAX_HERO.poster.m} />
        <img
          src={MAX_HERO.poster.d}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-[96%] w-auto max-w-none object-contain"
          style={{
            WebkitMaskImage: "linear-gradient(to bottom, #000 78%, transparent 100%)",
            maskImage: "linear-gradient(to bottom, #000 78%, transparent 100%)",
          }}
        />
      </picture>
    </div>
  );
}
