import { createContext } from "react";

export interface Settings {
  /** Nama pemain yang tampil di dashboard & papan peringkat */
  name: string;
  /** Efek suara aktif / mati */
  sound: boolean;
  /** Waktu menjawab tiap soal (detik) */
  timePerQuestion: number;
  /** Ukuran tampilan: otomatis (menyesuaikan layar), besar, atau jumbo (smartboard) */
  uiScale: UiScale;
}

export type UiScale = "auto" | "besar" | "jumbo";
export const UI_SCALES: { id: UiScale; label: string }[] = [
  { id: "auto", label: "Otomatis" },
  { id: "besar", label: "Besar" },
  { id: "jumbo", label: "Jumbo" },
];

export const DEFAULT_SETTINGS: Settings = {
  name: "Sobat Dolan",
  sound: true,
  timePerQuestion: 15,
  uiScale: "auto",
};

export const TIME_OPTIONS = [10, 15, 20, 30] as const;

const KEY = "dolan-pti-settings";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const p = JSON.parse(raw) as Partial<Settings>;
    return {
      name: typeof p.name === "string" && p.name.trim() ? p.name.trim().slice(0, 16) : DEFAULT_SETTINGS.name,
      sound: typeof p.sound === "boolean" ? p.sound : DEFAULT_SETTINGS.sound,
      timePerQuestion: TIME_OPTIONS.includes(p.timePerQuestion as (typeof TIME_OPTIONS)[number])
        ? (p.timePerQuestion as number)
        : DEFAULT_SETTINGS.timePerQuestion,
      uiScale: UI_SCALES.some((u) => u.id === p.uiScale) ? (p.uiScale as UiScale) : DEFAULT_SETTINGS.uiScale,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* penyimpanan tidak tersedia, abaikan */
  }
}

export const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS);