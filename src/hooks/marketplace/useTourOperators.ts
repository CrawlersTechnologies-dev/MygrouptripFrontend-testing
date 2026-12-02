import { useState, useEffect, useCallback } from "react";
import { TourOperatorProfile } from "@/types/marketplace";
import { operatorsService } from "@/services/marketplace/operators.service";

export function useTourOperators() {
  const [operators, setOperators] = useState<TourOperatorProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOperators = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await operatorsService.fetchTourOperators();
      setOperators(list);
    } catch (err: any) {
      setError(err?.message || "Failed to load tour operators.");
      setOperators([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOperators();
  }, [fetchOperators]);

  return {
    operators,
    loading,
    error,
    refetch: fetchOperators,
  };
}
