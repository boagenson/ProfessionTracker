"use client";

import { useCallback, useEffect, useState } from "react";
import type { PriceMap } from "./types";

const STORAGE_KEY = "wf-planner:prices:v1";

/**
 * User-edited material prices, persisted in localStorage.
 * Returns [prices, setPrice, loaded]; `loaded` flips once localStorage has
 * been read (it is not available during server rendering).
 */
export function usePrices(): [PriceMap, (itemId: string, copper: number | null) => void, boolean] {
  const [prices, setPrices] = useState<PriceMap>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const clean: PriceMap = {};
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === "number" && Number.isFinite(v) && v >= 0) clean[k] = v;
          }
          setPrices(clean);
        }
      }
    } catch {
      // Corrupt storage: start fresh.
    }
    setLoaded(true);
  }, []);

  const setPrice = useCallback((itemId: string, copper: number | null) => {
    setPrices((prev) => {
      const next = { ...prev };
      if (copper == null) delete next[itemId];
      else next[itemId] = copper;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage full or blocked: keep in-memory prices working.
      }
      return next;
    });
  }, []);

  return [prices, setPrice, loaded];
}
