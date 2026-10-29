import { fileKind, type MediaItem } from "./media";
import { saveFiles } from "./gallery-storage";

// A system file input works in browsers and Capacitor WebViews and includes videos.
// Its selected files are copies: it cannot remove the originals from Photos.
export async function importGalleryFiles(files: File[], existingIds: Set<string>): Promise<MediaItem[]> {
  const selected: { id: string; file: File; kind: MediaItem["kind"] }[] = [];
  const seen = new Set(existingIds);
  for (const file of files) {
    const kind = fileKind(file);
    if (!kind) continue;
    const id = `${file.name}:${file.size}:${file.lastModified}`;
    if (seen.has(id)) continue;
    seen.add(id);
    selected.push({ id, file, kind });
  }
  await saveFiles(selected);
  return selected.map(({ id, file, kind }) => {
    const url = URL.createObjectURL(file);
    return { id, url, thumb: kind === "video" ? undefined : url, kind, name: file.name,
      date: new Date(file.lastModified || Date.now()).toISOString(), sizeMB: file.size / (1024 * 1024) };
  });
}
