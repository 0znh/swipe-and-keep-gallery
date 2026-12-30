import { Capacitor, registerPlugin } from "@capacitor/core";
import type { MediaItem } from "./media";

interface NativeAsset {
  uri: string;
  name: string;
  timestamp: number;
  size: number;
  kind: "photo" | "video";
  screenshot?: boolean;
}
interface AndroidGalleryPlugin {
  requestAccess(): Promise<{ access: "full" | "limited" | "denied" }>;
  checkAccess(): Promise<{ access: "full" | "limited" | "denied" }>;
  listMedia(options: { offset: number; limit: number }): Promise<{ items: NativeAsset[]; hasMore: boolean }>;
  resolveMedia(options: { uri: string; size: number; network: boolean }): Promise<{ path: string; preview: boolean }>;
  deleteMedia(options: { uris: string[] }): Promise<{ cancelled: boolean; deletedUris: string[] }>;
}
const AndroidGallery = registerPlugin<AndroidGalleryPlugin>("AndroidGallery");
// Android and iOS both have a native gallery plugin with the same interface.
export const isAndroidGallery = () => Capacitor.isNativePlatform() && ["android", "ios"].includes(Capacitor.getPlatform());
export const nativeOS = () => (Capacitor.getPlatform() === "ios" ? "iOS" : "Android");
// iOS originals (ph://) have no URL of their own: useMediaSrc asks the plugin for a readable copy.
export const nativeMediaUrl = (uri: string) => (uri.startsWith("ph://") ? uri : Capacitor.convertFileSrc(uri));

const resolved = new Map<string, Promise<{ src: string; preview: boolean }>>();
export function resolveIosMedia(uri: string, size: number, network: boolean) {
  const key = `${size}:${network}:${uri}`;
  let result = resolved.get(key);
  if (!result) {
    result = AndroidGallery.resolveMedia({ uri, size, network })
      .then(({ path, preview }) => ({ src: Capacitor.convertFileSrc(path), preview }));
    // Previews and failures are asked again next time.
    result.then((value) => { if (value.preview) resolved.delete(key); }, () => resolved.delete(key));
    resolved.set(key, result);
  }
  return result;
}
if (typeof document !== "undefined" && Capacitor.getPlatform() === "ios") document.documentElement.classList.add("ios");

let loading: Promise<"full" | "limited"> | undefined;
export function loadAndroidGallery(onBatch: (items: MediaItem[]) => void, requestPermission = true) {
  if (loading) return loading;
  loading = readAndroidGallery(onBatch, requestPermission).finally(() => { loading = undefined; });
  return loading;
}

async function readAndroidGallery(onBatch: (items: MediaItem[]) => void, requestPermission: boolean) {
  const { access } = await (requestPermission ? AndroidGallery.requestAccess() : AndroidGallery.checkAccess());
  if (access === "denied") throw new Error("Autorisez l’accès aux photos et vidéos dans les réglages du téléphone, puis réessayez.");
  let offset = 0;
  let hasMore = true;
  while (hasMore) {
    const page = await AndroidGallery.listMedia({ offset, limit: 200 });
    onBatch(page.items.map((asset) => {
      const url = nativeMediaUrl(asset.uri);
      return { id: `android:${asset.uri}`, nativeUri: asset.uri, url,
        thumb: asset.kind === "video" ? undefined : url,
        name: asset.name, date: new Date(asset.timestamp).toISOString(),
        sizeMB: asset.size / (1024 * 1024),
        kind: asset.kind === "photo" && (asset.screenshot || /screenshot|capture.*cran/i.test(asset.name)) ? "screenshot" : asset.kind };
    }));
    offset += page.items.length;
    hasMore = page.hasMore && page.items.length > 0;
  }
  return access;
}

export const deleteAndroidOriginals = (uris: string[]) => AndroidGallery.deleteMedia({ uris });