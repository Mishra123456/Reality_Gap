import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import {
  fetchExpectations as apiFetch,
  createExpectationApi,
  completeExpectationApi,
} from "@/lib/api";

export type ExpectationUnit = "days" | "hours" | "currency" | "score";
export type ExpectationStatus = "ACTIVE" | "COMPLETED";

export interface Expectation {
  id: string;
  title: string;
  expectedValue: number;
  unit: ExpectationUnit;
  expectedDate: string;
  confidenceLevel: number; // 1–5
  status: ExpectationStatus;
  actualValue?: number;
  accuracy?: number;
  createdAt: string;
}

export interface NewExpectationData {
  title: string;
  expectedValue: number;
  unit: ExpectationUnit;
  expectedDate: string;
  confidenceLevel: number;
}

interface ExpectationContextValue {
  expectations: Expectation[];
  loading: boolean;
  error: string | null;
  addExpectation: (data: NewExpectationData) => Promise<void>;
  completeExpectation: (id: string, actualValue: number) => Promise<void>;
  refetch: () => Promise<void>;
}

const ExpectationContext = createContext<ExpectationContextValue | undefined>(undefined);

export function ExpectationProvider({ children }: { children: ReactNode }) {
  const [expectations, setExpectations] = useState<Expectation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setError(null);
      const data = await apiFetch();
      setExpectations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load expectations");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load on mount
  useEffect(() => {
    refetch();
  }, [refetch]);

  const addExpectation = useCallback(
    async (data: NewExpectationData) => {
      const created = await createExpectationApi(data);
      // Optimistic: prepend to list
      setExpectations((prev) => [created, ...prev]);
    },
    [],
  );

  const completeExpectation = useCallback(
    async (id: string, actualValue: number) => {
      const updated = await completeExpectationApi(id, actualValue);
      // Replace in list
      setExpectations((prev) =>
        prev.map((exp) => (exp.id === id ? updated : exp)),
      );
    },
    [],
  );

  return (
    <ExpectationContext.Provider
      value={{ expectations, loading, error, addExpectation, completeExpectation, refetch }}
    >
      {children}
    </ExpectationContext.Provider>
  );
}

export function useExpectations() {
  const ctx = useContext(ExpectationContext);
  if (!ctx) throw new Error("useExpectations must be used within ExpectationProvider");
  return ctx;
}
