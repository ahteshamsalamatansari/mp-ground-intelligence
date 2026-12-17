"use client";

import { useEffect, useRef } from "react";
import { CREATE_EVENT, type CreateEntity } from "./nav-config";

/**
 * Lets the global quick-create menu open a module's "create" dialog.
 * - When already on the module page, the menu dispatches CREATE_EVENT.
 * - When navigating from elsewhere, it links to `?new=1`; the page passes
 *   `autoCreate` so the dialog starts open and this hook tidies the URL.
 */
export function useCreateIntent(
  entity: CreateEntity,
  onCreate: () => void,
  autoCreate?: boolean
) {
  const ref = useRef(onCreate);
  useEffect(() => {
    ref.current = onCreate;
  });

  useEffect(() => {
    const handler = (e: Event) => {
      if ((e as CustomEvent<CreateEntity>).detail === entity) ref.current();
    };
    window.addEventListener(CREATE_EVENT, handler);
    return () => window.removeEventListener(CREATE_EVENT, handler);
  }, [entity]);

  useEffect(() => {
    if (!autoCreate) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("new")) {
      url.searchParams.delete("new");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, [autoCreate]);
}
