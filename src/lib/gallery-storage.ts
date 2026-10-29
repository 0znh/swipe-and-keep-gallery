import type { MediaItem } from "./media";

export interface GallerySnapshot {
  queue: MediaItem[];
  kept: MediaItem[];
  trashed: (MediaItem & { trashedAt: string })[];
  favorites: string[];
  history: { item: MediaItem; decision: "kept" | "trashed"; index: number; wasFavorite: boolean }[];
  filter: "all" | "photo" | "video" | "screenshot";
  fastMode: boolean;
}

let database: Promise<IDBDatabase> | undefined;
function openDatabase() {
  if (!database) database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("swipephoto-personal-gallery", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("files");
      request.result.createObjectStore("session");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = undefined; reject(request.error); };
  });
  return database;
}

function completed(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error("Sauvegarde interrompue"));
  });
}

export async function saveFiles(files: { id: string; file: File }[]) {
  const db = await openDatabase();
  const transaction = db.transaction("files", "readwrite");
  const done = completed(transaction);
  for (const { id, file } of files) transaction.objectStore("files").put(file, id);
  await done;
}

export async function saveGallery(snapshot: GallerySnapshot) {
  const db = await openDatabase();
  const transaction = db.transaction(["session", "files"], "readwrite");
  const done = completed(transaction);
  transaction.objectStore("session").put(snapshot, "current");
  const retained = new Set([...snapshot.queue, ...snapshot.kept, ...snapshot.trashed].map((item) => item.id));
  const cursor = transaction.objectStore("files").openKeyCursor();
  cursor.onsuccess = () => {
    const entry = cursor.result;
    if (!entry) return;
    if (!retained.has(String(entry.key))) transaction.objectStore("files").delete(entry.key);
    entry.continue();
  };
  await done;
}

export async function readGallery(): Promise<GallerySnapshot | undefined> {
  const db = await openDatabase();
  const transaction = db.transaction(["session", "files"], "readonly");
  const snapshotRequest = transaction.objectStore("session").get("current");
  const filesRequest = transaction.objectStore("files").getAll();
  const keysRequest = transaction.objectStore("files").getAllKeys();
  await completed(transaction);
  const snapshot = snapshotRequest.result as GallerySnapshot | undefined;
  if (!snapshot) return;
  const urls = new Map<string, string>();
  (keysRequest.result as IDBValidKey[]).forEach((key, index) => {
    const blob = filesRequest.result[index];
    if (blob instanceof Blob) urls.set(String(key), URL.createObjectURL(blob));
  });
  const hydrate = <T extends MediaItem>(items: T[]): T[] => items.flatMap((item) => {
    const url = urls.get(item.id);
    return url ? [{ ...item, url, thumb: item.kind === "video" ? undefined : url }] : [];
  });
  return { ...snapshot, queue: hydrate(snapshot.queue), kept: hydrate(snapshot.kept), trashed: hydrate(snapshot.trashed),
    history: snapshot.history.flatMap((entry) => {
      const item = hydrate([entry.item])[0];
      return item ? [{ ...entry, item }] : [];
    }) };
}