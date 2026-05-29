import { Capacitor } from "@capacitor/core";
import { Camera, GalleryPhotos } from "@capacitor/camera";
import type { MediaItem } from "./demo-media";

export const isNative = () => Capacitor.isNativePlatform();

/**
 * Opens the native photo picker (iOS Photos / Android gallery) and returns
 * the user's selected images as MediaItem[] ready for the swipe queue.
 *
 * Note: iOS/Android only let the user pick a subset at a time — to truly
 * iterate over the full camera roll without a picker, a plugin like
 * @capacitor-community/media is required (different permission model).
 */
export async function pickFromGallery(limit = 50): Promise<MediaItem[]> {
  if (!isNative()) {
    throw new Error("La pellicule n'est accessible que sur l'app iOS / Android.");
  }

  const result: GalleryPhotos = await Camera.pickImages({
    quality: 80,
    limit,
  });

  return result.photos.map((p, i) => ({
    id: `native-${Date.now()}-${i}`,
    url: p.webPath ?? "",
    thumb: p.webPath ?? "",
    kind: "photo" as const,
    name: `IMG_${i + 1}.${p.format ?? "jpg"}`,
    date: new Date().toISOString(),
    sizeMB: 0,
  }));
}
