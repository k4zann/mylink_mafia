"use client";

import { useSyncExternalStore } from "react";
import type { SubtitleChoice } from "./subtitles";

type Preferences = { sound: boolean; subtitles: SubtitleChoice };

const KEY = "mylink-feed-preferences";
// Silent at first: people open the feed at work.
const DEFAULTS: Preferences = { sound: false, subtitles: "ru" };

const listeners = new Set<() => void>();
let current: Preferences | undefined;

function read(): Preferences {
  if (!current) {
    try {
      current = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "") };
    } catch {
      current = DEFAULTS;
    }
  }
  return current as Preferences;
}

export function setPreferences(change: Partial<Preferences>) {
  current = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage is blocked: the choice still works until the page is closed.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Sound and subtitle choices, remembered in this browser. */
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, read, () => DEFAULTS);
}
