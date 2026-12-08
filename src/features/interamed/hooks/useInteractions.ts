// src/features/interamed/hooks/useInteractions.ts
import { useQuery } from "@tanstack/react-query";
import { verificarInteracoes } from "../services/api";
import type { InteractionResult } from "../lib/mergeInteractions";

export function useInteractions(drugs: string[]) {
  const query = useQuery({
    queryKey: ["interamed-interactions", drugs],
    queryFn: async (): Promise<InteractionResult[]> => (drugs.length < 2 ? [] : verificarInteracoes(drugs)),
    enabled: drugs.length >= 2,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  return {
    interactionsData: query.data,
    loadingInteractions: query.isLoading || query.isFetching,
    error: query.error,
  };
}
