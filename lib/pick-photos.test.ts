// lib/pick-photos.test.ts

import { describe, expect, it } from "vitest";
import {
  loadChosenPhotos,
  loadFirstPhotos,
  type PhotoCandidate,
} from "@/lib/pick-photos";

/** Items 1…n; the photo address says whether the "store" lets us load it */
function candidates(...kinds: ("ok" | "refused" | "none")[]): PhotoCandidate[] {
  return kinds.map((kind, index) => ({
    position: index + 1,
    url:
      kind === "none" ? null : `https://shop.example/${kind}/${index + 1}.jpg`,
  }));
}

/** A loader that records what was asked: refused stores and missing addresses give null */
function fakeLoader() {
  const asked: string[] = [];
  const load = async (url: string | null) => {
    if (url === null) return null;
    asked.push(url);
    return url.includes("/ok/") ? `data:${url}` : null;
  };
  return { load, asked };
}

describe("loadFirstPhotos", () => {
  it("skips refused photos until enough have loaded", async () => {
    const { load } = fakeLoader();
    const pick = await loadFirstPhotos(
      candidates("refused", "ok", "none", "ok", "ok", "ok", "ok"),
      load,
      4,
      8,
    );
    expect(pick.photos.map((photo) => photo.position)).toEqual([2, 4, 5, 6]);
    expect(pick.failed).toEqual([1, 3]);
  });

  it("fetches nothing more once the first photos load", async () => {
    const { load, asked } = fakeLoader();
    await loadFirstPhotos(
      candidates("ok", "ok", "ok", "ok", "ok", "ok"),
      load,
      4,
      8,
    );
    expect(asked).toHaveLength(4);
  });

  it("tries no more than the limit", async () => {
    const { load, asked } = fakeLoader();
    const pick = await loadFirstPhotos(
      candidates(...Array<"refused">(10).fill("refused"), "ok"),
      load,
      1,
      8,
    );
    expect(asked).toHaveLength(8);
    expect(pick.photos).toEqual([]);
  });

  it("keeps the earliest photos when a wave brings more than needed", async () => {
    const { load } = fakeLoader();
    const pick = await loadFirstPhotos(
      candidates("ok", "ok", "ok"),
      load,
      1,
      8,
    );
    expect(pick.photos.map((photo) => photo.position)).toEqual([1]);
  });
});

describe("loadChosenPhotos", () => {
  it("takes only the chosen items and leaves out the ones that fail", async () => {
    const { load } = fakeLoader();
    const all = candidates("ok", "refused", "ok", "ok");
    const chosen = [all[3], all[1], all[0]].filter(
      (item): item is PhotoCandidate => item !== undefined,
    );
    const pick = await loadChosenPhotos(chosen, load);
    expect(pick.photos.map((photo) => photo.position)).toEqual([4, 1]);
    expect(pick.failed).toEqual([2]);
  });
});
