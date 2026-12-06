// lib/guide-order.test.ts

import { describe, expect, it } from "vitest";
import { planInsert, planMove } from "@/lib/guide-order";

const GUIDE = [
  { id: "a", sortOrder: 0 },
  { id: "b", sortOrder: 10 },
  { id: "c", sortOrder: 20 },
];

describe("planInsert", () => {
  it("puts the item last when no position is given", () => {
    expect(planInsert(GUIDE, null)).toEqual({ sortOrder: 30, moves: [] });
  });

  it("puts the item last when the position is past the end", () => {
    expect(planInsert(GUIDE, 99)).toEqual({ sortOrder: 30, moves: [] });
  });

  it("starts an empty guide at 0", () => {
    expect(planInsert([], 1)).toEqual({ sortOrder: 0, moves: [] });
  });

  it("makes room at position 2 by moving the items below it", () => {
    expect(planInsert(GUIDE, 2)).toEqual({
      sortOrder: 10,
      moves: [
        { id: "b", sortOrder: 20 },
        { id: "c", sortOrder: 30 },
      ],
    });
  });

  it("puts the item first", () => {
    expect(planInsert(GUIDE, 1).sortOrder).toBe(0);
    expect(planInsert(GUIDE, 1).moves).toHaveLength(3);
  });

  it("tidies uneven numbers left by old moves", () => {
    const uneven = [
      { id: "a", sortOrder: 5 },
      { id: "b", sortOrder: 40 },
    ];
    expect(planInsert(uneven, 2)).toEqual({
      sortOrder: 10,
      moves: [
        { id: "a", sortOrder: 0 },
        { id: "b", sortOrder: 20 },
      ],
    });
  });
});

describe("planMove", () => {
  it("moves the last item to the top", () => {
    expect(planMove(GUIDE, "c", 1)).toEqual([
      { id: "a", sortOrder: 10 },
      { id: "b", sortOrder: 20 },
      { id: "c", sortOrder: 0 },
    ]);
  });

  it("moves the first item to the middle", () => {
    expect(planMove(GUIDE, "a", 2)).toEqual([
      { id: "b", sortOrder: 0 },
      { id: "a", sortOrder: 10 },
    ]);
  });

  it("changes nothing when the item is already there", () => {
    expect(planMove(GUIDE, "b", 2)).toEqual([]);
  });

  it("ignores an unknown item", () => {
    expect(planMove(GUIDE, "x", 1)).toEqual([]);
  });
});
