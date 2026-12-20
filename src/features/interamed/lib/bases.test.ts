import { beforeAll, describe, expect, it, vi } from "vitest";
import { carregarBases, chaveFonetica, nomeDDInter, principiosDe, procurarParDDInter, buscarNaAnvisa } from "./bases";
import { checkInteractions } from "./interactions";

beforeAll(async () => { await carregarBases(); }, 30_000);

describe("ANVISA: nome comercial → princípio ativo", () => {
  it("Rivotril vira Clonazepam e Novalgina vira Dipirona", () => {
    expect(principiosDe("Rivotril")).toEqual(["Clonazepam"]);
    expect(principiosDe("Novalgina")).toEqual(["Dipirona"]);
  });
  it("tira o sal e separa as associações", () => {
    expect(principiosDe("Cloridrato de Sertralina")).toEqual(["Sertralina"]);
    expect(principiosDe("Losartana Potássica + Hidroclorotiazida").sort()).toEqual(["Hidroclorotiazida", "Losartana"]);
  });
  it("nome desconhecido fica como veio", () => {
    expect(principiosDe("Xyzabc")).toEqual(["Xyzabc"]);
  });
  it("autocompletar acha a marca na lista local", () => {
    expect(buscarNaAnvisa("rivotril").some((m) => m.PRINCIPIO_ATIVO.includes("clonazepam"))).toBe(true);
  });
});

describe("DDInter 2.0", () => {
  it("liga nomes em português aos nomes em inglês", () => {
    expect(chaveFonetica("Fenitoína")).toBe(chaveFonetica("Phenytoin"));
    expect(nomeDDInter("Varfarina")).toBe("Warfarin");
    expect(nomeDDInter("Ácido Acetilsalicílico")).toBe("Acetylsalicylic acid");
  });
  it("não inventa par: Dipirona (metamizol) não existe no DDInter", () => {
    expect(nomeDDInter("Dipirona")).toBeNull();
    expect(procurarParDDInter("Dipirona", "Clonazepam")).toBeNull();
  });
  it("Fluconazol + Sinvastatina vem do DDInter como grave, com a fonte", async () => {
    const [r] = await checkInteractions(["Fluconazol", "Sinvastatina"], async () => null);
    expect(r!.severity).toBe("grave");
    expect(r!.source).toBe("ddinter2");
    expect(r!.sourceLabel).toContain("DDInter 2.0");
  });
  it("a base curada continua com prioridade sobre o DDInter", async () => {
    const [r] = await checkInteractions(["Varfarina", "Ibuprofeno"], async () => null);
    expect(r!.source).toBe("local");
  });
  it("marca comercial entra na checagem: Rivotril + Omeprazol", async () => {
    const [r] = await checkInteractions(["Rivotril", "Omeprazol"], async () => null);
    expect(r!.severity).toBe("moderada");
    expect(r!.description).toContain("Rivotril (clonazepam)");
  });
  it("Dipirona + Clonazepam segue não verificada sem dado real", async () => {
    const bula = vi.fn(async () => null);
    const [r] = await checkInteractions(["Dipirona", "Clonazepam"], bula);
    expect(r!.severity).toBe("nao_verificada");
  });
});
