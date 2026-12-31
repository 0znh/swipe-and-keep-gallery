import { dateLocale } from "./i18n";
import { create } from "zustand";
import type { MediaItem, MediaKind } from "./media";
import { readGallery, saveGallery, type GallerySnapshot } from "./gallery-storage";

export type Decision = "kept" | "trashed";
export type FilterKind = "all" | MediaKind;
export interface TrashedItem extends MediaItem { trashedAt: string }
interface State extends Omit<GallerySnapshot, "favorites"> {
  index: number;
  favorites: Set<string>;
  ready: boolean;
  storageError: string | null;
  current: () => MediaItem | undefined;
  visibleQueue: () => MediaItem[];
  decide: (decision: Decision) => void;
  toggleFavorite: (id?: string) => void;
  undo: () => void;
  setFilter: (filter: FilterKind) => void;
  toggleFastMode: () => void;
  restore: (id: string) => void;
  purgeExpired: () => void;
  emptyTrash: () => void;
  removeDeletedTrash: (ids: string[]) => void;
  loadQueue: (items: MediaItem[]) => void;
}
export const TRASH_DAYS_TOTAL = 30;
const DAY = 24 * 60 * 60 * 1000;

export const useSortStore = create<State>((set, get) => ({
  queue: [], index: 0, kept: [], trashed: [], favorites: new Set(), history: [],
  filter: "all", fastMode: false, ready: false, storageError: null,
  visibleQueue: () => {
    const { queue, filter } = get();
    return filter === "all" ? queue : queue.filter((item) => item.kind === filter);
  },
  current: () => get().visibleQueue()[0],
  decide: (decision) => {
    const state = get();
    const item = state.current();
    if (!item) return;
    const favorites = new Set(state.favorites);
    if (decision === "trashed") favorites.delete(item.id);
    set({ queue: state.queue.filter((entry) => entry.id !== item.id), favorites,
      kept: decision === "kept" ? [...state.kept, item] : state.kept,
      trashed: decision === "trashed" ? [...state.trashed, { ...item, trashedAt: new Date().toISOString() }] : state.trashed,
      history: [...state.history, { item, decision, index: state.queue.indexOf(item), wasFavorite: state.favorites.has(item.id) }].slice(-50) });
  },
  toggleFavorite: (id) => {
    const target = id ?? get().current()?.id;
    if (!target) return;
    const favorites = new Set(get().favorites);
    if (favorites.has(target)) favorites.delete(target); else favorites.add(target);
    set({ favorites });
  },
  undo: () => {
    const state = get();
    const last = state.history.at(-1);
    if (!last) return;
    const queue = [...state.queue];
    queue.splice(last.index, 0, last.item);
    const favorites = new Set(state.favorites);
    if (last.wasFavorite) favorites.add(last.item.id);
    set({ queue, favorites, kept: state.kept.filter((item) => item.id !== last.item.id),
      trashed: state.trashed.filter((item) => item.id !== last.item.id), history: state.history.slice(0, -1) });
  },
  setFilter: (filter) => set({ filter }),
  toggleFastMode: () => set({ fastMode: !get().fastMode }),
  restore: (id) => {
    const state = get();
    const item = state.trashed.find((entry) => entry.id === id);
    if (!item) return;
    const { trashedAt, ...media } = item;
    void trashedAt;
    set({ queue: [media, ...state.queue], trashed: state.trashed.filter((entry) => entry.id !== id),
      history: [], filter: "all" });
  },
  purgeExpired: () => {
    const state = get();
    const trashed = state.trashed.filter((item) => item.nativeUri || Date.now() - new Date(item.trashedAt).getTime() < TRASH_DAYS_TOTAL * DAY);
    if (trashed.length !== state.trashed.length) set({ trashed, history: [] });
  },
  emptyTrash: () => {
    const state = get();
    state.removeDeletedTrash(state.trashed.filter((item) => !item.nativeUri).map((item) => item.id));
  },
  removeDeletedTrash: (ids) => {
    const deleted = new Set(ids);
    set((state) => ({ trashed: state.trashed.filter((item) => !deleted.has(item.id)),
      history: state.history.filter((entry) => !deleted.has(entry.item.id)) }));
  },
  loadQueue: (items) => {
    const state = get();
    const ids = new Set([...state.queue, ...state.kept, ...state.trashed].map((item) => item.id));
    const fresh = items.filter((item) => !ids.has(item.id));
    // Reloading a known gallery must not rewrite the save or reset the filter.
    if (!fresh.length) return;
    set({ queue: [...state.queue, ...fresh], filter: "all" });
  },
}));

let initialized: Promise<void> | undefined;
let writes = Promise.resolve();
export function initializeGallery() {
  if (initialized) return initialized;
  initialized = (async () => {
    try {
      const snapshot = await readGallery();
      if (snapshot) useSortStore.setState({ ...snapshot, favorites: new Set(snapshot.favorites) });
    } catch {
      useSortStore.setState({ storageError: "La sauvegarde locale est indisponible. Vérifiez l’espace disponible et les réglages de votre navigateur." });
    }
    useSortStore.setState({ ready: true });
    useSortStore.subscribe((state, previous) => {
      if (state.queue === previous.queue && state.kept === previous.kept && state.trashed === previous.trashed &&
        state.history === previous.history && state.favorites === previous.favorites && state.filter === previous.filter && state.fastMode === previous.fastMode) return;
      const retained = new Set([...state.queue, ...state.kept, ...state.trashed].map((item) => item.id));
      const removed = [...previous.queue, ...previous.kept, ...previous.trashed].filter((item) => !retained.has(item.id));
      const snapshot: GallerySnapshot = { queue: state.queue, kept: state.kept, trashed: state.trashed,
        history: state.history, favorites: [...state.favorites], filter: state.filter, fastMode: state.fastMode };
      writes = writes.then(() => saveGallery(snapshot, removed.map((item) => item.id))).then(() => {
        for (const item of removed) URL.revokeObjectURL(item.url);
        useSortStore.setState({ storageError: null });
      }).catch(() => useSortStore.setState({ storageError: "Vos dernières actions n’ont pas pu être sauvegardées sur cet appareil." }));
    });
    useSortStore.getState().purgeExpired();
  })();
  return initialized;
}
export function daysLeft(trashedAt: string) {
  return Math.max(0, Math.ceil((TRASH_DAYS_TOTAL * DAY - (Date.now() - new Date(trashedAt).getTime())) / DAY));
}
export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(dateLocale(), { day: "2-digit", month: "short", year: "numeric" });
}
export type { MediaItem, MediaKind };
