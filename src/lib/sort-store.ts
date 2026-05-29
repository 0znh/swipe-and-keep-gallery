import { create } from "zustand";
import { DEMO_MEDIA, type MediaItem, type MediaKind } from "./demo-media";

export type Decision = "kept" | "trashed";
export type FilterKind = "all" | "photo" | "video" | "screenshot";

export interface TrashedItem extends MediaItem {
  trashedAt: string;
}

interface HistoryEntry {
  item: MediaItem;
  decision: Decision;
  index: number;
  wasFavorite: boolean;
}

interface State {
  queue: MediaItem[];
  index: number;
  kept: MediaItem[];
  trashed: TrashedItem[];
  favorites: Set<string>;
  history: HistoryEntry[];
  filter: FilterKind;
  fastMode: boolean;
  freedMB: number;

  current: () => MediaItem | undefined;
  upcoming: (n?: number) => MediaItem[];
  visibleQueue: () => MediaItem[];

  decide: (decision: Decision) => void;
  toggleFavorite: (id?: string) => void;
  undo: () => void;
  setFilter: (f: FilterKind) => void;
  toggleFastMode: () => void;
  restore: (id: string) => void;
  purgeExpired: () => void;
  emptyTrash: () => void;
  reset: () => void;
  loadQueue: (items: MediaItem[]) => void;
}

const TRASH_DAYS = 30;

export const useSortStore = create<State>((set, get) => ({
  queue: DEMO_MEDIA,
  index: 0,
  kept: [],
  trashed: [],
  favorites: new Set(),
  history: [],
  filter: "all",
  fastMode: false,
  freedMB: 0,

  current: () => {
    const { visibleQueue } = get();
    return visibleQueue()[0];
  },
  upcoming: (n = 3) => get().visibleQueue().slice(1, 1 + n),
  visibleQueue: () => {
    const { queue, index, filter } = get();
    const remaining = queue.slice(index);
    if (filter === "all") return remaining;
    return remaining.filter((m) => m.kind === filter);
  },

  decide: (decision) => {
    const { queue, index, kept, trashed, history, favorites } = get();
    const visible = get().visibleQueue();
    const item = visible[0];
    if (!item) return;
    const realIndex = queue.indexOf(item);
    const wasFavorite = favorites.has(item.id);

    if (decision === "kept") {
      set({
        kept: [...kept, item],
        history: [...history, { item, decision, index: realIndex, wasFavorite }].slice(-50),
      });
    } else {
      set({
        trashed: [...trashed, { ...item, trashedAt: new Date().toISOString() }],
        freedMB: +(get().freedMB + item.sizeMB).toFixed(1),
        history: [...history, { item, decision, index: realIndex, wasFavorite }].slice(-50),
      });
      if (wasFavorite) {
        const f = new Set(favorites);
        f.delete(item.id);
        set({ favorites: f });
      }
    }
    // advance index past this item
    set({ index: realIndex + 1 });
  },

  toggleFavorite: (id) => {
    const cur = id ?? get().current()?.id;
    if (!cur) return;
    const f = new Set(get().favorites);
    if (f.has(cur)) f.delete(cur);
    else f.add(cur);
    set({ favorites: f });
  },

  undo: () => {
    const { history, kept, trashed, favorites } = get();
    const last = history[history.length - 1];
    if (!last) return;
    if (last.decision === "kept") {
      set({ kept: kept.filter((k) => k.id !== last.item.id) });
    } else {
      set({
        trashed: trashed.filter((t) => t.id !== last.item.id),
        freedMB: +(get().freedMB - last.item.sizeMB).toFixed(1),
      });
    }
    if (last.wasFavorite) {
      const f = new Set(favorites);
      f.add(last.item.id);
      set({ favorites: f });
    }
    set({
      index: last.index,
      history: history.slice(0, -1),
    });
  },

  setFilter: (filter) => set({ filter }),
  toggleFastMode: () => set({ fastMode: !get().fastMode }),

  restore: (id) => {
    const { trashed, queue, index } = get();
    const item = trashed.find((t) => t.id === id);
    if (!item) return;
    const { trashedAt, ...rest } = item;
    void trashedAt;
    // Re-insert at current position so it appears next
    const newQueue = [...queue.slice(0, index), rest, ...queue.slice(index)];
    set({
      trashed: trashed.filter((t) => t.id !== id),
      queue: newQueue,
      freedMB: +(get().freedMB - item.sizeMB).toFixed(1),
    });
  },

  purgeExpired: () => {
    const now = Date.now();
    const cutoff = TRASH_DAYS * 24 * 60 * 60 * 1000;
    set({ trashed: get().trashed.filter((t) => now - new Date(t.trashedAt).getTime() < cutoff) });
  },

  emptyTrash: () => {
    const { trashed, freedMB } = get();
    const freed = trashed.reduce((sum, t) => sum + t.sizeMB, 0);
    set({ trashed: [], freedMB: +(freedMB - freed).toFixed(1) });
  },

  reset: () => set({
    queue: [...DEMO_MEDIA].sort(() => Math.random() - 0.5),
    index: 0, kept: [], trashed: [], favorites: new Set(), history: [], freedMB: 0,
  }),

  loadQueue: (items) => set({
    queue: items,
    index: 0, kept: [], trashed: [], favorites: new Set(), history: [], freedMB: 0,
  }),
}));

export function daysLeft(trashedAt: string) {
  const ms = TRASH_DAYS * 24 * 60 * 60 * 1000 - (Date.now() - new Date(trashedAt).getTime());
  return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export const TRASH_DAYS_TOTAL = TRASH_DAYS;
export type { MediaItem, MediaKind };
