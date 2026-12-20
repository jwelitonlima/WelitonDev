/**
 * Arquivos do M.A.X. gerados por scripts/max-hero/build-hero.py.
 * Os nomes levam o hash do conteúdo: por isso /max/v2/* tem cache "immutable"
 * (vercel.json). Reprocessou? Troque os caminhos aqui e no <head> do index.html.
 */
export interface FontesMax {
  video: { d: string; m: string };
  poster: { d: string; m: string };
}

export const MAX_HERO: FontesMax = {
  video: { d: "/max/v2/hero-d.60178381.mp4", m: "/max/v2/hero-m.741f6f81.mp4" },
  poster: { d: "/max/v2/hero-d.205cca29.webp", m: "/max/v2/hero-m.be87481a.webp" },
};

export const MAX_TRABALHANDO: FontesMax = {
  video: { d: "/max/v2/trabalhando-d.354e5fbc.mp4", m: "/max/v2/trabalhando-m.31519a30.mp4" },
  poster: { d: "/max/v2/trabalhando-d.066de767.webp", m: "/max/v2/trabalhando-m.114973a1.webp" },
};
