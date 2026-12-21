// lib/guide-order.test.ts

import { describe, expect, it } from "vitest";
import { compareOrder, firstNewPosition, planInsert } from "@/lib/guide-order";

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

describe("compareOrder", () => {
  it("puts the smaller sort_order first", () => {
    expect(
      compareOrder({ id: "b", sortOrder: 0 }, { id: "a", sortOrder: 10 }),
    ).toBeLessThan(0);
  });

  it("breaks a tie by id, so equal numbers still have one order", () => {
    const tied = [
      { id: "b", sortOrder: 10 },
      { id: "a", sortOrder: 10 },
    ];
    expect([...tied].sort(compareOrder).map((item) => item.id)).toEqual([
      "a",
      "b",
    ]);
  });

  it("plans an insert around tied items in that same order", () => {
    const tied = [
      { id: "b", sortOrder: 0 },
      { id: "a", sortOrder: 0 },
    ];
    expect(planInsert(tied, 1)).toEqual({
      sortOrder: 0,
      moves: [
        { id: "a", sortOrder: 10 },
        { id: "b", sortOrder: 20 },
      ],
    });
  });
});

describe("firstNewPosition", () => {
  it("puts new products at the end by default", () => {
    expect(firstNewPosition("", 12)).toBe(13);
    expect(firstNewPosition("  ", 0)).toBe(1);
  });

  it("follows the position field", () => {
    expect(firstNewPosition("1", 12)).toBe(1);
    expect(firstNewPosition(" 5 ", 12)).toBe(5);
  });

  it("treats anything unusable as the end", () => {
    expect(firstNewPosition("40", 12)).toBe(13);
    expect(firstNewPosition("0", 12)).toBe(13);
    expect(firstNewPosition("2.5", 12)).toBe(13);
    expect(firstNewPosition("abc", 12)).toBe(13);
  });
});
