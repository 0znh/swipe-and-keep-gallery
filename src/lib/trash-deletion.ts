import type { MediaItem } from "./media";

type NativeDelete = (uris: string[]) => Promise<{ cancelled: boolean; deletedUris: string[] }>;

// Never infer deletion from a successful dialog alone: Android must verify each URI.
export async function confirmedTrashDeletion(items: MediaItem[], deleteNative: NativeDelete): Promise<string[]> {
  const native = items.filter((item) => item.nativeUri);
  if (!native.length) return items.map((item) => item.id);
  const result = await deleteNative(native.flatMap((item) => item.nativeUri ? [item.nativeUri] : []));
  if (result.cancelled) return [];
  const verified = new Set(result.deletedUris);
  return items.filter((item) => !item.nativeUri || verified.has(item.nativeUri)).map((item) => item.id);
}