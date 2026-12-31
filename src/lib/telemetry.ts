// Anonymous usage counters. No identifier, no file name, no media ever leaves the phone.
import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";
import { create } from "zustand";
import { translate, useLang } from "./i18n";
import { useSortStore } from "./sort-store";
import { APP_VERSION } from "./version";

const ENDPOINT = "https://swipephoto-stats.swipephoto-0znh.workers.dev/ping";
type Action = "kept" | "trashed" | "deleted" | "converted";
interface Saved { installed?: boolean; day?: string; month?: string; pending: Partial<Record<Action, number>> }

function read(): Saved {
  try { return { pending: {}, ...JSON.parse(localStorage.getItem("sp-stats-data") ?? "{}") }; }
  catch { return { pending: {} }; }
}
function write(data: Saved) {
  try { localStorage.setItem("sp-stats-data", JSON.stringify(data)); return true; }
  catch { return false; }
}
function initialConsent() {
  try { return localStorage.getItem("sp-stats") !== "off"; } catch { return false; }
}

export const useStatsConsent = create<{ enabled: boolean; setEnabled: (enabled: boolean) => void }>((set) => ({
  enabled: initialConsent(),
  setEnabled: (enabled) => {
    set({ enabled });
    try { localStorage.setItem("sp-stats", enabled ? "on" : "off"); } catch { /* session only */ }
    if (!enabled) write({ ...read(), pending: {} });
  },
}));

export function track(action: Action, count = 1) {
  if (!useStatsConsent.getState().enabled || count <= 0) return;
  const data = read();
  data.pending[action] = (data.pending[action] ?? 0) + count;
  write(data);
}

let sending = false;
export async function sendStats() {
  if (sending || !Capacitor.isNativePlatform() || !useStatsConsent.getState().enabled) return;
  const data = read();
  const today = new Date().toISOString().slice(0, 10);
  const install = !data.installed;
  const day = data.day !== today;
  const month = data.month !== today.slice(0, 7);
  const sent = { ...data.pending };
  if (!day && !Object.keys(sent).length) return;
  if (!write(data)) return; // never send what we cannot remember having sent
  sending = true;
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ platform: Capacitor.getPlatform(), version: APP_VERSION, lang: useLang.getState().lang, install, day, month, ...sent }),
    });
    if (!response.ok) return;
    const latest = read();
    for (const key of Object.keys(sent) as Action[]) {
      const left = (latest.pending[key] ?? 0) - (sent[key] ?? 0);
      if (left > 0) latest.pending[key] = left; else delete latest.pending[key];
    }
    write({ ...latest, installed: true, day: today, month: today.slice(0, 7) });
  } catch { /* offline: tried again later */ } finally { sending = false; }
}

let started = false;
export function startStats() {
  if (started || !Capacitor.isNativePlatform()) return;
  started = true;
  useSortStore.subscribe((state, previous) => {
    const last = state.history.at(-1);
    if (last && last !== previous.history.at(-1) && state.queue.length < previous.queue.length) track(last.decision);
  });
  document.addEventListener("visibilitychange", () => void sendStats());
  // Very first launch: tell the user and leave time to switch it off before anything is sent.
  if (useStatsConsent.getState().enabled && !read().installed) {
    toast.info(translate("Statistiques anonymes activées. Vous pouvez les couper dans les paramètres."), { duration: 8000 });
  } else void sendStats();
}
