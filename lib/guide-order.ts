// lib/guide-order.ts

import { SORT_ORDER_STEP } from "@/lib/constants/guides";

/** An item of a guide and its place: smaller sort_order comes first */
export interface OrderedItem {
  id: string;
  sortOrder: number;
}

/**
 * The order the site and the admin show: sort_order, then id for equal numbers.
 * The database function move_guide_item uses the same rule, so every place agrees.
 * Plain < compares ids like Postgres compares uuids (lowercase hex, same length).
 */
export function compareOrder(a: OrderedItem, b: OrderedItem): number {
  if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
  if (a.id === b.id) return 0;
  return a.id < b.id ? -1 : 1;
}

export interface InsertPlan {
  /** sort_order for the new item */
  sortOrder: number;
  /** Items that must move to make room, with their new sort_order */
  moves: OrderedItem[];
}

/**
 * Where a new item goes. Without a position, or past the end, it goes last and nothing moves.
 * At position N (1 = first) the guide is renumbered 0, 10, 20…, and only items whose number
 * changes are returned, so the database gets as few updates as possible.
 */
export function planInsert(
  items: readonly OrderedItem[],
  position: number | null,
): InsertPlan {
  const sorted = [...items].sort(compareOrder);
  const last = sorted.at(-1);

  if (position === null || position > sorted.length) {
    return {
      sortOrder: last ? last.sortOrder + SORT_ORDER_STEP : 0,
      moves: [],
    };
  }

  const index = Math.max(0, position - 1);
  const moves: OrderedItem[] = [];

  // Slot "index" is kept free for the new item
  sorted.forEach((item, i) => {
    const slot = i < index ? i : i + 1;
    const next = slot * SORT_ORDER_STEP;
    if (next !== item.sortOrder) moves.push({ id: item.id, sortOrder: next });
  });

  return { sortOrder: index * SORT_ORDER_STEP, moves };
}

/**
 * The place the first of several new products will get in a guide of `count` items,
 * from the admin's "position" field: empty, not a whole number, below 1 or past the
 * end all mean "at the end" (count + 1), the same as the server and move_guide_item.
 * The next products follow one by one, so product i (from 0) lands at start + i.
 */
export function firstNewPosition(input: string, count: number): number {
  const end = count + 1;
  const value = Number(input.trim());
  if (input.trim() === "" || !Number.isInteger(value) || value < 1) return end;
  return Math.min(value, end);
}
