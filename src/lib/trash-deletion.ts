import type { MediaItem } from "./media";

type NativeDelete = (uris: string[]) => Promise<{ cancelled: boolean; deletedUris: string[] }>;

// Never infer deletion from a successful dialog alone: Android must verify each URI.
export async function confirmedTrashDeletion(items: MediaItem[], deleteNative: NativeDelete): Promise<string[]> {
  const native = items.filter((item) => item.nativeUri);
  if (!native.length) return items.map((item) => item.id);
  const verified = new Set<string>();
  let completed = true;
  for (let offset = 0; offset < native.length; offset += 500) {
    try {
      const result = await deleteNative(native.slice(offset, offset + 500).flatMap((item) => item.nativeUri ? [item.nativeUri] : []));
      if (result.cancelled) { completed = false; break; }
      result.deletedUris.forEach((uri) => verified.add(uri));
    } catch { completed = false; break; }
  }
  return items.filter((item) => item.nativeUri ? verified.has(item.nativeUri) : completed).map((item) => item.id);
}