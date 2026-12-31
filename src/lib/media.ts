import { translate } from "./i18n";
export type MediaKind = "photo" | "video" | "screenshot";

export interface MediaItem {
  id: string;
  url: string;
  thumb?: string;
  kind: MediaKind;
  name: string;
  date: string;
  sizeMB: number;
  nativeUri?: string;
}

export function fileKind(file: Pick<File, "type" | "name">): MediaKind | undefined {
  if (file.type.startsWith("video/") || /\.(mp4|mov|m4v|webm|avi|3gp|mkv)$/i.test(file.name)) return "video";
  if (file.type.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|heic|heif|avif|bmp)$/i.test(file.name)) {
    return /screenshot|screen[_ -]?shot|capture[_ -]?(d.ecran|écran|ecran)/i.test(file.name) ? "screenshot" : "photo";
  }
  return undefined;
}

export function formatMediaSize(sizeMB: number) {
  if (sizeMB < 1) return `${Math.max(1, Math.round(sizeMB * 1024))} ${translate("Ko")}`;
  if (sizeMB >= 1024) return `${(sizeMB / 1024).toFixed(1)} ${translate("Go")}`;
  return `${sizeMB.toFixed(1)} ${translate("Mo")}`;
}