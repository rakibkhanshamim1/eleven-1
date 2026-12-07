"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Keeps a small list in localStorage. Long-running jobs (dubbing, studio
 * projects) live upstream, so we only remember their ids locally.
 */
export function useLocalList<T>(key: string, max = 40) {
  const [items, setItems] = useState<T[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setItems(JSON.parse(raw) as T[]);
    } catch {
      /* ignore corrupt storage */
    }
    setReady(true);
  }, [key]);

  const persist = useCallback(
    (next: T[]) => {
      setItems(next);
      try {
        localStorage.setItem(key, JSON.stringify(next.slice(0, max)));
      } catch {
        /* storage full or unavailable */
      }
    },
    [key, max],
  );

  const add = useCallback((item: T) => persist([item, ...items].slice(0, max)), [items, persist, max]);
  const update = useCallback(
    (match: (item: T) => boolean, patch: Partial<T>) =>
      persist(items.map((i) => (match(i) ? { ...i, ...patch } : i))),
    [items, persist],
  );
  const remove = useCallback((match: (item: T) => boolean) => persist(items.filter((i) => !match(i))), [items, persist]);
  const clear = useCallback(() => persist([]), [persist]);

  return { items, ready, add, update, remove, clear, setAll: persist };
}
