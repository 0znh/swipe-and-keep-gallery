import { beforeEach, describe, expect, test } from "bun:test";
import { daysLeft, TRASH_DAYS_TOTAL, useSortStore } from "./sort-store";
import { fileKind, type MediaItem } from "./media";

const photo: MediaItem = { id: "photo", name: "personal.jpg", url: "blob:photo", date: "2026-10-29", kind: "photo", sizeMB: 2 };
const video: MediaItem = { ...photo, id: "video", name: "personal.mp4", url: "blob:video", kind: "video", sizeMB: 8 };
beforeEach(() => useSortStore.setState({ queue: [], kept: [], trashed: [], history: [], favorites: new Set(), filter: "all", fastMode: false }));

describe("personal gallery rules", () => {
  test("starts without demo media", () => expect(useSortStore.getState().queue).toEqual([]));
  test("accepts both personal photos and videos", () => {
    expect(fileKind({ name: "my-photo.jpg", type: "image/jpeg" })).toBe("photo");
    expect(fileKind({ name: "my-video.mov", type: "video/quicktime" })).toBe("video");
    expect(fileKind({ name: "document.pdf", type: "application/pdf" })).toBeUndefined();
  });
  test("filtering videos does not skip unsorted photos", () => {
    const state = useSortStore.getState();
    state.loadQueue([photo, video]); state.setFilter("video"); state.decide("kept"); state.setFilter("all");
    expect(useSortStore.getState().current()?.id).toBe("photo");
    expect(useSortStore.getState().kept.map((item) => item.id)).toEqual(["video"]);
  });
  test("undo returns the trashed file and its favorite", () => {
    const state = useSortStore.getState();
    state.loadQueue([photo, video]); state.toggleFavorite(photo.id); state.decide("trashed"); state.undo();
    expect(useSortStore.getState().queue.map((item) => item.id)).toEqual(["photo", "video"]);
    expect(useSortStore.getState().trashed).toEqual([]);
    expect(useSortStore.getState().favorites.has("photo")).toBe(true);
  });
  test("restore returns a file from app trash", () => {
    const state = useSortStore.getState(); state.loadQueue([photo]); state.decide("trashed"); state.restore("photo");
    expect(useSortStore.getState().current()?.id).toBe("photo");
    expect(useSortStore.getState().trashed.length).toBe(0);
  });
  test("delete all clears trash and prevents undo resurrection but keeps other files", () => {
    const state = useSortStore.getState(); state.loadQueue([photo, video]); state.decide("trashed"); state.emptyTrash(); state.undo();
    expect(useSortStore.getState().trashed).toEqual([]);
    expect(useSortStore.getState().history).toEqual([]);
    expect(useSortStore.getState().queue.map((item) => item.id)).toEqual(["video"]);
  });
  test("trash expires at 30 days and not at 29 days", () => {
    const now = Date.now(); const day = 86400000;
    expect(TRASH_DAYS_TOTAL).toBe(30);
    useSortStore.setState({ trashed: [{ ...photo, trashedAt: new Date(now - 30 * day).toISOString() }, { ...video, trashedAt: new Date(now - 29 * day).toISOString() }] });
    useSortStore.getState().purgeExpired();
    expect(useSortStore.getState().trashed.map((item) => item.id)).toEqual(["video"]);
    expect(daysLeft(new Date(now - 30 * day).toISOString())).toBe(0);
  });
  test("adding media preserves prior decisions and ignores duplicates", () => {
    const state = useSortStore.getState(); state.loadQueue([photo]); state.decide("kept"); state.loadQueue([photo, video]);
    expect(useSortStore.getState().kept.map((item) => item.id)).toEqual(["photo"]);
    expect(useSortStore.getState().queue.map((item) => item.id)).toEqual(["video"]);
  });
});