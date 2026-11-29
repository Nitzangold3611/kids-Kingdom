"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** Value computed only in the browser (server and first paint get `fallback`). */
export function useClientValue<T>(get: () => T, fallback: T): T {
  return useSyncExternalStore(noop, get, () => fallback);
}
