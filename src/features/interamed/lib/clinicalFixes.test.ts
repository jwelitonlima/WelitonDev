import { describe, it, expect } from "vitest";
import { encontrarMedicamentos, getInteraction, MEDS } from "./meds";
import { gerarSugestaoAprazamento } from "./aprazamento";
import { classificarGravidade, nomeParaFda } from "./openfda";

describe("Item 1: extração de medicamentos por palavra inteira", () => {
  it("não inventa remédios a partir de palavras comuns", () => {
    const texto = "Paciente: Maria da Silva. Tomar 1 comprimido de Omeprazol 20mg ao dia";
    expect(encontrarMedicamentos(texto)).toEqual(["Omeprazol"]);
  });
  it("reconhece sais e sinônimos", () => {
    expect(encontrarMedicamentos("Cloridrato de Amiodarona 200mg")).toEqual(["Amiodarona"]);
    expect(encontrarMedicamentos("AAS 100mg")).toEqual(["Ácido Acetilsalicílico"]);
  });
});

describe("Item 2: gravidade da OpenFDA usa só o trecho do par", () => {
  it("trecho com 'monitor' é moderada mesmo que a bula tenha 'contraindicated' em outro lugar", () => {
    expect(classificarGravidade("...use with warfarin: monitor inr closely...")).toBe("Moderate");
    expect(classificarGravidade("...concomitant use is contraindicated...")).toBe("Major");
    expect(classificarGravidade("...may slightly increase levels...")).toBe("Minor");
  });
});

describe("Item 3: nomes em inglês para a OpenFDA", () => {
  it("traduz nomes da base e nomes da ANVISA", () => {
    expect(nomeParaFda("Varfarina")).toBe("warfarin");
    expect(nomeParaFda("Ácido Acetilsalicílico")).toBe("aspirin");
    expect(nomeParaFda("Cloridrato De Amiodarona")).toBe("amiodarone");
  });
});

describe("Item 4: aprazamento não perde doses", () => {
  it("Furosemida 6/6h mantém 4 doses", () => {
    expect(gerarSugestaoAprazamento(6, "Furosemida", "Diurético")).toHaveLength(4);
  });
  it("Dipirona 6/6h e Heparina 8/8h mantêm todas as doses", () => {
    expect(gerarSugestaoAprazamento(6, "Dipirona")).toHaveLength(4);
    expect(gerarSugestaoAprazamento(8, "Heparina")).toHaveLength(3);
  });
  it("frequência inválida não trava", () => {
    expect(gerarSugestaoAprazamento(0, "X")).toEqual([]);
  });
});

describe("Item 5: interações alcançáveis", () => {
  it("Metotrexato e Verapamil estão na lista de busca", () => {
    expect(MEDS).toContain("Metotrexato");
    expect(MEDS).toContain("Verapamil");
    expect(getInteraction("Metotrexato", "Ibuprofeno").severity).toBe("grave");
  });
  it("nome vindo da ANVISA bate com a base local", () => {
    expect(getInteraction("Cloridrato De Amiodarona", "Digoxina").severity).toBe("grave");
  });
});
