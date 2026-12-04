import { useSyncExternalStore } from "react";

const STORAGE_KEY = "kaneo:dismissed-update-version";
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function readDismissedUpdateVersion(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeDismissedUpdateVersion(version: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, version);
  } catch {
    // Storage unavailable (private mode or constrained test sandbox).
  }
  notify();
}

export function clearDismissedUpdateVersion(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage unavailability.
  }
  notify();
}

export function useDismissedUpdateVersion(): string | null {
  return useSyncExternalStore(
    (onStoreChange) => {
      listeners.add(onStoreChange);
      return () => {
        listeners.delete(onStoreChange);
      };
    },
    readDismissedUpdateVersion,
    () => null,
  );
}
