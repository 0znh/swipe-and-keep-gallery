import { useEffect, useState } from "react";
import { resolveIosMedia } from "@/lib/android-gallery";
import type { MediaItem } from "@/lib/media";

// size > 0: image preview of that size; size 0: the video file; null: nothing needed yet.
export function useMediaSrc(item: MediaItem, size: number | null) {
  const uri = item.nativeUri?.startsWith("ph://") ? item.nativeUri : undefined;
  const [state, setState] = useState<{ key: string; src?: string; error?: string; waiting?: boolean }>({ key: "" });
  const key = `${size}:${uri}`;
  useEffect(() => {
    if (!uri || size === null) return;
    let active = true;
    const update = (next: { src?: string; error?: string; waiting?: boolean }) => { if (active) setState({ key, ...next }); };
    const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
    // First what the phone already has, then the iCloud original if needed.
    const download = (preview?: string) => {
      update({ src: preview, waiting: true });
      resolveIosMedia(uri, size, true).then(
        ({ src }) => update({ src }),
        (error) => update(preview ? { src: preview } : { error: message(error) }),
      );
    };
    if (size === 0) download();
    else resolveIosMedia(uri, size, false).then(
      ({ src, preview }) => (preview ? download(src) : update({ src })),
      () => download(),
    );
    return () => { active = false; };
  }, [uri, size, key]);
  if (!uri) return { src: size === null ? undefined : size === 0 ? item.url : (item.thumb ?? item.url), error: undefined, waiting: false };
  const current = state.key === key ? state : undefined;
  return { src: current?.src, error: current?.error, waiting: !!current?.waiting };
}
