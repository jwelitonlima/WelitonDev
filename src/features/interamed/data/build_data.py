# src/features/interamed/data/build_data.py
# Gera os arquivos de dados compactos do InteraMed a partir das fontes públicas oficiais.
#
#   1) ANVISA — "Dados abertos de medicamentos" (registros):
#      https://dados.anvisa.gov.br/dados/DADOS_ABERTOS_MEDICAMENTOS.csv  (separador ";", latin-1)
#      Usa só registros com SITUACAO_REGISTRO = "Ativo". Gera nome comercial -> princípio(s) ativo(s).
#   2) DDInter 2.0 — https://ddinter2.scbdd.com/download/ (8 CSVs: code_A, B, D, H, L, P, R, V)
#      Licença CC BY-NC-SA 4.0 (https://ddinter2.scbdd.com/terms/). Usa só Major/Moderate/Minor.
#
# Uso: python -I build_data.py <DADOS_ABERTOS_MEDICAMENTOS.csv> <pasta_com_os_csvs_do_ddinter>
# Saída (nesta pasta): anvisa.js e ddinter.js
import csv
import glob
import os
import re
import sys
import unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))

# Sais, hidratos e formas que não mudam o princípio ativo (ex.: "cloridrato de amiodarona" -> "amiodarona").
SAIS = {
    "cloridrato", "dicloridrato", "bromidrato", "sulfato", "fosfato", "maleato", "mesilato", "besilato",
    "succinato", "tartarato", "hemitartarato", "citrato", "fumarato", "hemifumarato", "hiclato", "nitrato",
    "mononitrato", "dinitrato", "acetato", "valerato", "propionato", "dipropionato", "furoato", "sodico", "sodica",
    "potassico", "potassica", "calcico", "calcica", "magnesico", "magnesica", "monoidratado", "monoidratada",
    "di-hidratado", "di-hidratada", "tri-hidratado", "tri-hidratada", "hemi-hidratado", "hemi-hidratada",
    "sesqui-hidratado", "sesqui-hidratada", "trihidratado", "trihidratada", "diidratado", "diidratada",
    "anidro", "anidra", "micronizado", "micronizada", "de", "do", "da", "dissodico", "dissodica", "bissulfato",
    "pentaidratado", "pentaidratada", "hexaidratado", "hexaidratada", "base",
}


def sem_acento(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def limpar_principio(p: str) -> str:
    p = re.sub(r"\s+", " ", p.strip().lower())
    if not p:
        return ""
    palavras = p.split(" ")
    resto = [w for w in palavras if sem_acento(w) not in SAIS]
    # "cloreto de sódio" e afins: se sobrar nada, mantém o original
    return " ".join(resto) if resto else p


def gerar_anvisa(caminho: str) -> None:
    marcas: dict[str, set[str]] = {}
    with open(caminho, encoding="latin-1", newline="") as f:
        for r in csv.DictReader(f, delimiter=";"):
            if r["SITUACAO_REGISTRO"].strip() != "Ativo":
                continue
            nome = re.sub(r"\s+", " ", r["NOME_PRODUTO"].strip().upper())
            princ = [limpar_principio(x) for x in r["PRINCIPIO_ATIVO"].split(",")]
            princ = [x for x in princ if x]
            if not nome or not princ:
                continue
            marcas.setdefault(nome, set()).update(princ)

    principios = sorted({p for v in marcas.values() for p in v})
    idx = {p: i for i, p in enumerate(principios)}
    linhas = [f"{m}\t{','.join(str(idx[p]) for p in sorted(v))}" for m, v in sorted(marcas.items())]
    with open(os.path.join(AQUI, "anvisa.js"), "w", encoding="utf-8", newline="\n") as out:
        out.write("// Gerado por build_data.py. Fonte: ANVISA, dados abertos de medicamentos (registros ativos).\n")
        out.write("// https://dados.anvisa.gov.br/dados/DADOS_ABERTOS_MEDICAMENTOS.csv\n")
        out.write("/** Princípios ativos (minúsculas), um por linha. */\n")
        out.write(f"export const PRINCIPIOS = {js_str(chr(10).join(principios))};\n")
        out.write("/** \"NOME DO PRODUTO\\tíndices dos princípios\", um por linha. */\n")
        out.write(f"export const PRODUTOS = {js_str(chr(10).join(linhas))};\n")
    print("anvisa:", len(marcas), "produtos,", len(principios), "princípios")


B36 = "0123456789abcdefghijklmnopqrstuvwxyz"


def b36(n: int, largura: int) -> str:
    s = ""
    for _ in range(largura):
        s = B36[n % 36] + s
        n //= 36
    return s


def gerar_ddinter(pasta: str) -> None:
    pares: dict[tuple[str, str], str] = {}
    for arq in sorted(glob.glob(os.path.join(pasta, "*.csv"))):
        with open(arq, encoding="utf-8", newline="") as f:
            for r in csv.DictReader(f):
                nivel = r["Level"].strip()
                if nivel not in ("Major", "Moderate", "Minor"):
                    continue
                a, b = sorted([r["Drug_A"].strip(), r["Drug_B"].strip()])
                pares[(a, b)] = nivel
    nomes = sorted({n for par in pares for n in par})
    assert len(nomes) < 36**3
    idx = {n: i for i, n in enumerate(nomes)}
    cod = {"Major": "M", "Moderate": "m", "Minor": "n"}
    corpo = "".join(b36(idx[a], 3) + b36(idx[b], 3) + cod[n] for (a, b), n in sorted(pares.items()))
    with open(os.path.join(AQUI, "ddinter.js"), "w", encoding="utf-8", newline="\n") as out:
        out.write("// Gerado por build_data.py. Fonte: DDInter 2.0 (https://ddinter2.scbdd.com/), licença CC BY-NC-SA 4.0.\n")
        out.write("// Só pares com gravidade Major/Moderate/Minor. Não é validação clínica.\n")
        out.write("/** Nomes dos fármacos (inglês), um por linha. */\n")
        out.write(f"export const NOMES = {js_str(chr(10).join(nomes))};\n")
        out.write("/** Pares: 3 caracteres base36 (fármaco A) + 3 (fármaco B) + gravidade (M=Major, m=Moderate, n=Minor). */\n")
        out.write(f"export const PARES = {js_str(corpo)};\n")
    print("ddinter:", len(pares), "pares,", len(nomes), "fármacos")


def js_str(s: str) -> str:
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n").replace("\t", "\\t") + '"'


if __name__ == "__main__":
    gerar_anvisa(sys.argv[1])
    gerar_ddinter(sys.argv[2])
