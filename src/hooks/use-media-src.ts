import { useEffect, useState } from "react";
import { resolveIosMedia } from "@/lib/android-gallery";
import type { MediaItem } from "@/lib/media";

// size > 0: image preview of that size; size 0: the video file; null: nothing needed yet.
export function useMediaSrc(item: MediaItem, size: number | null) {
  const uri = item.nativeUri?.startsWith("ph://") ? item.nativeUri : undefined;
  const [state, setState] = useState<{ key: string; src?: string; error?: string }>({ key: "" });
  const key = `${size}:${uri}`;
  useEffect(() => {
    if (!uri || size === null) return;
    let active = true;
    resolveIosMedia(uri, size).then(
      (src) => { if (active) setState({ key, src }); },
      (error) => { if (active) setState({ key, error: error instanceof Error ? error.message : String(error) }); },
    );
    return () => { active = false; };
  }, [uri, size, key]);
  if (!uri) return { src: size === null ? undefined : size === 0 ? item.url : (item.thumb ?? item.url), error: undefined };
  return state.key === key ? { src: state.src, error: state.error } : { src: undefined, error: undefined };
}
