"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads a JSON resource for the signed-in user and exposes the usual
 * loading/error/reload surface. `select` maps the response to local state.
 */
export function useApiResource<T>(
  url: string | null,
  select: (json: unknown) => T,
  initial: T,
  label: string
) {
  const [data, setData] = useState<T>(initial);
  // `loading` is derived from the URL that has finished loading, so a newly
  // signed-in user shows a spinner without setting state from an effect body.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectRef = useRef(select);

  useEffect(() => {
    selectRef.current = select;
  });

  const reload = useCallback(async () => {
    if (!url) return;
    try {
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? `Failed to load ${label}`);
      setData(selectRef.current(json));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to load ${label}`);
    } finally {
      setLoadedUrl(url);
    }
  }, [url, label]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const loading = url !== null && loadedUrl !== url;
  return { data, setData, loading, error, setError, reload };
}
