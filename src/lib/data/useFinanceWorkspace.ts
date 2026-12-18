"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import {
  fetchFinanceWorkspace,
  type FinanceWorkspaceData,
} from "@/lib/data/finance-service";

export function useFinanceWorkspace() {
  const [data, setData] = useState<FinanceWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase no está configurado.");
      setLoading(false);
      return;
    }

    try {
      const workspace = await fetchFinanceWorkspace(supabase);
      setData(workspace);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los datos financieros."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();

    if (!supabase) {
      Promise.resolve().then(() => {
        if (!active) return;
        setError("Supabase no está configurado.");
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    fetchFinanceWorkspace(supabase)
      .then((workspace) => {
        if (!active) return;
        setData(workspace);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar los datos financieros."
        );
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { data, loading, error, reload };
}
