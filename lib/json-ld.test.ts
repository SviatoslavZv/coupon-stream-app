// lib/json-ld.test.ts

import { describe, expect, it } from "vitest";
import { safeJsonLd } from "@/lib/json-ld";

describe("safeJsonLd", () => {
  it("cannot close the script tag it lives in", () => {
    const text = safeJsonLd({ name: "Shoes</script><script>alert(1)" });
    expect(text).not.toContain("</script>");
    expect(JSON.parse(text)).toEqual({
      name: "Shoes</script><script>alert(1)",
    });
  });
});
