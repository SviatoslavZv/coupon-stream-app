"use client";

import { actionClass } from "@/components/ui/button-styles";

export default function DeleteStoreButton() {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!confirm("Delete this store and ALL its coupons?")) {
          e.preventDefault();
        }
      }}
      className={actionClass("danger")}
    >
      Delete
    </button>
  );
}
