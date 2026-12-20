import { describe, it, expect, vi } from "vitest";
import { checkInteractions, pairCount } from "./interactions";

describe("pairCount", () => {
  it("calcula combinações n escolhe 2", () => {
    expect(pairCount(3)).toBe(3);
    expect(pairCount(5)).toBe(10);
    expect(pairCount(10)).toBe(45);
  });
});

describe("checkInteractions", () => {
  it("Varfarina + Ibuprofeno vem da base local como grave, sem consultar a OpenFDA", async () => {
    const bula = vi.fn(async () => null);
    const [r] = await checkInteractions(["Varfarina", "Ibuprofeno"], bula);
    expect(r!.severity).toBe("grave");
    expect(r!.source).toBe("local");
    expect(bula).not.toHaveBeenCalled();
  });

  it("fora da base local e do DDInter, estima pela bula e baixa cada bula uma vez só", async () => {
    const bula = vi.fn(async (nome: string) =>
      nome === "Paracetamol" ? "... use with caution and monitor when given with loratadine ..." : null,
    );
    const res = await checkInteractions(["Paracetamol", "Loratadina", "Dipirona"], bula);
    const par = res.find((r) => r.drugA === "Paracetamol" && r.drugB === "Loratadina")!;
    expect(par.severity).toBe("moderada");
    expect(par.source).toBe("ddinter");
    expect(bula).toHaveBeenCalledTimes(3);
  });

  it("sem dado em nenhuma fonte, marca como não verificada", async () => {
    const [r] = await checkInteractions(["Paracetamol", "Loratadina"], async () => null);
    expect(r!.severity).toBe("nao_verificada");
  });
});
