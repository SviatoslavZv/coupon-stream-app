"use client";

import { DANGER_ACTION_CLASS } from "@/components/ui/button-styles";

export default function DeleteStoreButton() {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!confirm("Delete this store and ALL its coupons?")) {
          e.preventDefault();
        }
      }}
      className={DANGER_ACTION_CLASS}
    >
      Delete
    </button>
  );
}
