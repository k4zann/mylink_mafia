import { useSyncExternalStore } from "react";

const KEY = "mycity-night";
const listeners = new Set<() => void>();
let night: boolean | undefined;

function read(): boolean {
  if (night === undefined) {
    try {
      night = localStorage.getItem(KEY) === "on";
    } catch {
      night = false;
    }
  }
  return night;
}

export function setNight(value: boolean) {
  night = value;
  try {
    localStorage.setItem(KEY, value ? "on" : "off");
  } catch {
    // Storage is blocked: the choice still works until the page is closed.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Night mode, remembered in this browser. */
export const useNight = () =>
  useSyncExternalStore(subscribe, read, () => false);
