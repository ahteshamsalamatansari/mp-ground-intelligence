"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import type { OpsEntityKey } from "@/lib/ops-config";
import type { Constituency } from "@/types/mp-intel";

const OPS_CHANGE_EVENT = "mp-intel-ops-change";

function readStorage<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T[]) {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent(OPS_CHANGE_EVENT, { detail: key }));
}

export function useOpsCollection<
  T extends { id: string; constituency_no: number },
>(
  entity: OpsEntityKey,
  initialItems: T[],
  sourceMode: "supabase" | "local-seed",
  constituencies: Constituency[]
) {
  const storageKey = `mp-intel-ops-${entity}`;
  const [supabaseItems, setSupabaseItems] = useState<T[]>(initialItems);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const byNo = useMemo(
    () => new Map(constituencies.map((c) => [c.no, c])),
    [constituencies]
  );

  const enrich = useCallback(
    (item: T): T => {
      const seat = byNo.get(item.constituency_no);
      return {
        ...item,
        constituency_name: seat?.name ?? `#${item.constituency_no}`,
        district: seat?.primary_district ?? "",
      };
    },
    [byNo]
  );

  const localRaw = useSyncExternalStore(
    (onStoreChange) => {
      const onStorage = () => onStoreChange();
      const onCustom = (ev: Event) => {
        const detail = (ev as CustomEvent<string>).detail;
        if (detail === storageKey) onStoreChange();
      };
      window.addEventListener("storage", onStorage);
      window.addEventListener(OPS_CHANGE_EVENT, onCustom);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(OPS_CHANGE_EVENT, onCustom);
      };
    },
    () => window.localStorage.getItem(storageKey),
    () => null
  );

  const items = useMemo(() => {
    const base =
      sourceMode === "supabase"
        ? supabaseItems
        : localRaw
          ? readStorage<T>(storageKey, initialItems)
          : initialItems;
    return base.map(enrich);
  }, [sourceMode, supabaseItems, localRaw, storageKey, initialItems, enrich]);

  const createItem = useCallback(
    async (payload: Record<string, unknown>): Promise<T | null> => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/ops/${entity}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          item?: T;
          error?: string;
        };
        if (!res.ok || !data.item) {
          throw new Error(data.error || "Failed to create item");
        }
        const created = enrich(data.item);
        if (sourceMode === "supabase") {
          setSupabaseItems((prev) => [created, ...prev]);
        } else {
          const current = readStorage<T>(storageKey, initialItems);
          writeStorage(storageKey, [created, ...current]);
        }
        return created;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Create failed");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [entity, enrich, sourceMode, storageKey, initialItems]
  );

  const updateItem = useCallback(
    async (id: string, updates: Record<string, unknown>): Promise<boolean> => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/ops/${entity}/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        const data = (await res.json()) as {
          item?: Partial<T>;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || "Failed to update item");
        }
        const patch = (data.item ?? updates) as Partial<T>;
        const applyPatch = (list: T[]) =>
          list.map((it) => (it.id === id ? enrich({ ...it, ...patch }) : it));

        if (sourceMode === "supabase") {
          setSupabaseItems((prev) => applyPatch(prev));
        } else {
          const current = readStorage<T>(storageKey, initialItems);
          writeStorage(storageKey, applyPatch(current));
        }
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Update failed");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [entity, enrich, sourceMode, storageKey, initialItems]
  );

  const deleteItem = useCallback(
    async (id: string): Promise<boolean> => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/ops/${entity}/${id}`, {
          method: "DELETE",
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(data.error || "Failed to delete item");
        }
        if (sourceMode === "supabase") {
          setSupabaseItems((prev) => prev.filter((it) => it.id !== id));
        } else {
          const current = readStorage<T>(storageKey, initialItems);
          writeStorage(
            storageKey,
            current.filter((it) => it.id !== id)
          );
        }
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Delete failed");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [entity, sourceMode, storageKey, initialItems]
  );

  return {
    items,
    busy,
    error,
    createItem,
    updateItem,
    deleteItem,
  };
}
