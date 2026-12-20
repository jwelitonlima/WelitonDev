"""
Reprocessa os vídeos "alfa empilhado" do M.A.X. (metade de cima = cor, metade de baixo = máscara):
  - apaga o anel/faixa de luz do chão e dissolve o tronco com degradê (sem corte duro);
  - remove o arco/fragmentos soltos ao redor (só fica o corpo);
  - centraliza o personagem na horizontal;
  - com --preenche=0.36, fecha os furos da máscara na cabeça (cabelo escuro que a máscara deixou
    transparente e que virava mancha branca em fundo claro), só da linha 0 até essa fração da altura;
  - gera MP4 (H.264) + WebM (VP9) em 2 tamanhos, e o poster WebP com transparência real do 1º quadro;
  - nomes com hash do conteúdo (cache imutável).
Uso: python3 scripts/max-hero/build-hero.py <entrada.mp4> <prefixo> [fade_ini fade_fim] [--nocenter] [--preenche=0.36]
Requer: ffmpeg, numpy, opencv-python.
"""
import sys, subprocess, hashlib, json, os, shutil
import numpy as np, cv2

ENTRADA, PREFIXO = sys.argv[1], sys.argv[2]
SAIDA = "public/max/v2"
os.makedirs(SAIDA, exist_ok=True)
ARGS = [a for a in sys.argv[3:] if not a.startswith("--")]
CENTRALIZAR = "--nocenter" not in sys.argv
PREENCHE = next((float(a.split("=")[1]) for a in sys.argv if a.startswith("--preenche=")), 0.0)  # 0 = desligado
ALFA_MIOLO = 0.94  # opacidade mínima dentro da cabeça (o hero fica entre 0,85 e 1)
FADE_INI, FADE_FIM = (float(ARGS[0]), float(ARGS[1])) if len(ARGS) >= 2 else (0.76, 0.86)  # fração da altura onde o tronco dissolve

def ler_quadros(caminho):
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", caminho]))["streams"][0]
    w, h = info["width"], info["height"]
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", caminho, "-vf", "scale=in_color_matrix=bt709:in_range=tv", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
    n = w * h * 3
    quadros = []
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        quadros.append(np.frombuffer(b, np.uint8).reshape(h, w, 3))
    return quadros, w, h

def suave(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

quadros, W, H = ler_quadros(ENTRADA)
hh = H // 2
y = np.linspace(0, 1, hh, dtype=np.float32)[:, None]
fade_v = 1 - suave(y, FADE_INI, FADE_FIM)
peso_cabeca = 1 - suave(y, PREENCHE, PREENCHE + 0.06) if PREENCHE else None

def fechar_furos(a):
    """Devolve a máscara com o miolo da silhueta preenchido (só buracos fechados, nunca o fundo de fora)."""
    sil = cv2.morphologyEx((a > 0.35).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    borda = cv2.copyMakeBorder(sil, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0)
    cv2.floodFill(borda, None, (0, 0), 1)  # pinta o fundo de fora; o que sobra em 0 é buraco fechado
    cheio = sil | (1 - borda[1:-1, 1:-1])
    miolo = cv2.GaussianBlur(cv2.erode(cheio, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1.5)
    return np.maximum(a, miolo * ALFA_MIOLO * peso_cabeca)

cores, alfas, centros = [], [], []
for q in quadros:
    cor = q[:hh].copy()
    a = q[hh:, :, 2].astype(np.float32) / 255.0 * fade_v
    bin_ = (a > 0.2).astype(np.uint8)
    bin_ = cv2.morphologyEx(bin_, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, rot, st, _ = cv2.connectedComponentsWithStats(bin_, connectivity=8)
    if n > 1:
        maior = st[1:, cv2.CC_STAT_AREA].max()
        manter = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 0.04 * maior]
        corpo = np.isin(rot, manter).astype(np.uint8)
    else:
        corpo = bin_
    mascara = cv2.GaussianBlur(cv2.dilate(corpo, np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 3)
    a2 = np.clip(a * mascara, 0, 1)
    a2[y[:, 0] >= FADE_FIM] = 0
    if PREENCHE: a2 = fechar_furos(a2)
    cor = (cor.astype(np.float32) * mascara[..., None] * (a2 > 0)[..., None]).astype(np.uint8)
    cores.append(cor); alfas.append(a2)
    faixa = a2[int(hh * .35):int(hh * .65)]
    xs = np.arange(faixa.shape[1], dtype=np.float32)[None, :]
    centros.append(float((faixa * xs).sum() / max(faixa.sum(), 1e-6)))

dx = float(round(W / 2 - float(np.median(centros)))) if CENTRALIZAR else 0.0  # inteiro: sem reamostrar (não suaviza)
TAMANHOS = {}
# Só tamanhos que dividem a fonte por fator INTEIRO (nativo e metade exata): fator quebrado cria moiré nas listras.
for chave, div in (("d", 1), ("m", 2)):
    assert W % (2 * div) == 0 and hh % (2 * div) == 0, "fonte não divide por fator inteiro com pares"
    TAMANHOS[chave] = (W // div, hh // div)  # metade (cor) em px
print(f"{len(quadros)} quadros; centro mediano x={np.median(centros):.1f}/{W/2:.0f}; deslocamento dx={dx:.1f}px")
M = np.float32([[1, 0, dx], [0, 1, 0]])
cores = [cv2.warpAffine(c, M, (W, hh)) for c in cores]
alfas = [cv2.warpAffine(a, M, (W, hh)) for a in alfas]

hashes = {}
for chave, (tw, th) in TAMANHOS.items():
    pilha = []
    for c, a in zip(cores, alfas):
        c2 = c if (tw, th) == (W, hh) else cv2.resize(c, (tw, th), interpolation=cv2.INTER_AREA)
        a2 = (a * 255).astype(np.uint8)
        if (tw, th) != (W, hh): a2 = cv2.resize(a2, (tw, th), interpolation=cv2.INTER_AREA)
        pilha.append(np.vstack([c2, cv2.cvtColor(a2, cv2.COLOR_GRAY2BGR)]))
    tmp = f"{SAIDA}/_{PREFIXO}-{chave}"
    # poster = 1º quadro real, RGBA
    c0 = pilha[0][:th]
    a0 = pilha[0][th:, :, 0]
    cv2.imwrite(f"{tmp}.webp", np.dstack([c0, a0]), [cv2.IMWRITE_WEBP_QUALITY, 92])
    cmd_base = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{tw}x{th*2}", "-r", "24", "-i", "-"]
    vf = "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"
    cor_tags = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]
    # WebM/VP9 testado: ficou ~40% MAIOR que o H.264 neste conteúdo, então só MP4 (toca em todo navegador)
    for ext, cod in (("mp4", ["-c:v", "libx264", "-preset", "slower", "-crf", "20", "-movflags", "+faststart"]),):
        p = subprocess.Popen(cmd_base + ["-vf", vf] + cor_tags + cod + ["-an", f"{tmp}.{ext}"], stdin=subprocess.PIPE)
        for f in pilha: p.stdin.write(f.tobytes())
        p.stdin.close(); p.wait()
    for ext in ("mp4", "webp"):
        h = hashlib.sha256(open(f"{tmp}.{ext}", "rb").read()).hexdigest()[:8]
        destino = f"{PREFIXO}-{chave}.{h}.{ext}"
        for velho in os.listdir(SAIDA):
            if velho.startswith(f"{PREFIXO}-{chave}.") and velho.endswith("." + ext) and velho != destino: os.remove(f"{SAIDA}/{velho}")
        shutil.move(f"{tmp}.{ext}", f"{SAIDA}/{destino}")
        hashes[f"{chave}.{ext}"] = f"/max/v2/{destino}"
        print(destino, os.path.getsize(f"{SAIDA}/{destino}") // 1024, "KB")
print(json.dumps(hashes, indent=1))  # copie os caminhos para src/components/max-holograma/assets.ts
