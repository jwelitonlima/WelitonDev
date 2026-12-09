import { FreightItem } from "@/data/freightData";

// Formato que o agente devolve (o mesmo que o antigo fluxo do n8n usava)
export interface AgentActionLog {
  id: string;
  timestamp: string;
  freightCode: string;
  riskLevel: "baixo" | "medio" | "alto" | "critico";
  reasoning: string;
  actionTaken: string;
}

export interface AgentResponse {
  success: boolean;
  message: string;
  logs: AgentActionLog[];
}

// O agente roda numa função do próprio portfólio (api/frete/analisar.ts).
// A chave da Groq fica só no servidor; o navegador nunca vê endereço de webhook nem chave.
const AGENT_ENDPOINT = "/api/frete/analisar";

export const analyzeFreightsWithAgent = async (freights: FreightItem[]): Promise<AgentResponse> => {
  const freightsToAnalyze = freights.filter(
    (f) => f.status === "critico" || f.status === "atrasado" || f.incidents.length > 0
  );

  if (freightsToAnalyze.length === 0) {
    return {
      success: true,
      message: "Nenhum frete com risco detectado no momento.",
      logs: [],
    };
  }

  // Envia só os campos que o agente usa (nada de coordenadas ou histórico completo)
  const payload = freightsToAnalyze.slice(0, 30).map((f) => ({
    code: f.code,
    origin: f.origin,
    destination: f.destination,
    client: f.client,
    status: f.status,
    eta: f.eta,
    carrier: f.carrier,
    progress: f.progress,
    incidents: f.incidents.map((i) => ({ type: i.type, description: i.description, resolved: i.resolved })),
  }));

  const response = await fetch(AGENT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ freights: payload }),
  });

  const data = (await response.json().catch(() => null)) as AgentResponse | null;

  if (!response.ok || !data) {
    throw new Error(data?.message || `Erro na API: ${response.status}`);
  }

  return data;
};
