// lib/guide-order.ts

import { SORT_ORDER_STEP } from "@/lib/constants/guides";

/** An item of a guide and its place: smaller sort_order comes first */
export interface OrderedItem {
  id: string;
  sortOrder: number;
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
  const sorted = [...items].sort((a, b) => a.sortOrder - b.sortOrder);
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
 * New sort_order values to put an existing item at position N (1 = first).
 * The same plan as inserting it anew: take it out, then insert it at N.
 */
export function planMove(
  items: readonly OrderedItem[],
  id: string,
  position: number,
): OrderedItem[] {
  const moving = items.find((item) => item.id === id);
  if (!moving) return [];

  const others = items.filter((item) => item.id !== id);
  const plan = planInsert(others, position);
  return plan.sortOrder === moving.sortOrder
    ? plan.moves
    : [...plan.moves, { id, sortOrder: plan.sortOrder }];
}
