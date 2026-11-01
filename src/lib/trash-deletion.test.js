import { describe, expect, test } from "bun:test";
import { confirmedTrashDeletion } from "./trash-deletion";
import { useSortStore } from "./sort-store";

const photo = { id: "native-photo", nativeUri: "content://media/external/images/media/1", kind: "photo", name: "photo.jpg", url: "native:photo", date: "2026-11-01", sizeMB: 2 };
const video = { ...photo, id: "native-video", nativeUri: "content://media/external/video/media/2", kind: "video" };

describe("Android confirmed original deletion", () => {
  test("refusal retains photos and videos in app trash", async () => {
    const ids = await confirmedTrashDeletion([photo, video], async () => ({ cancelled: true, deletedUris: [] }));
    expect(ids).toEqual([]);
  });
  test("system failure retains photos and videos", async () => {
    const ids = await confirmedTrashDeletion([photo, video], async () => { throw new Error("Android failed"); });
    expect(ids).toEqual([]);
  });
  test("only verified deleted originals are removed", async () => {
    const ids = await confirmedTrashDeletion([photo, video], async (uris) => {
      expect(uris).toEqual([photo.nativeUri, video.nativeUri]);
      return { cancelled: false, deletedUris: [photo.nativeUri] };
    });
    expect(ids).toEqual([photo.id]);
  });
  test("emptyTrash cannot bypass system confirmation for originals", () => {
    useSortStore.setState({ trashed: [{ ...photo, trashedAt: "2026-01-01" }], history: [] });
    useSortStore.getState().emptyTrash();
    expect(useSortStore.getState().trashed.map((item) => item.id)).toEqual([photo.id]);
  });
  test("native original references survive 30-day expiration", () => {
    useSortStore.setState({ trashed: [{ ...photo, trashedAt: "2026-01-01" }], history: [] });
    useSortStore.getState().purgeExpired();
    expect(useSortStore.getState().trashed.map((item) => item.id)).toEqual([photo.id]);
  });
  test("partial deletion preserves remaining trash and its undo", () => {
    useSortStore.setState({ queue: [], kept: [], trashed: [photo, video].map((item) => ({ ...item, trashedAt: "2026-11-01" })),
      history: [photo, video].map((item, index) => ({ item, index, decision: "trashed", wasFavorite: false })) });
    useSortStore.getState().removeDeletedTrash([photo.id]);
    expect(useSortStore.getState().trashed.map((item) => item.id)).toEqual([video.id]);
    expect(useSortStore.getState().history.map((entry) => entry.item.id)).toEqual([video.id]);
  });
  test("large deletion stops on refusal and keeps earlier verified results", async () => {
    const items = Array.from({ length: 501 }, (_, index) => ({ ...photo, id: `${index}`, nativeUri: `content://media/external/images/media/${index}` }));
    let calls = 0;
    const ids = await confirmedTrashDeletion(items, async (uris) => {
      calls++;
      return calls === 1 ? { cancelled: false, deletedUris: uris } : { cancelled: true, deletedUris: [] };
    });
    expect(calls).toBe(2);
    expect(ids.length).toBe(500);
    expect(ids.includes("500")).toBe(false);
  });
});