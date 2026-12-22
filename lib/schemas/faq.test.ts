// lib/schemas/faq.test.ts

import { describe, expect, it } from "vitest";
import {
  FAQ_FIELD_NAMES,
  FAQ_LIMITS,
  faqPairsSchema,
  readFaqPairs,
  readStoredFaq,
} from "@/lib/schemas/faq";

function formWith(pairs: [string, string][]): FormData {
  const formData = new FormData();
  for (const [question, answer] of pairs) {
    formData.append(FAQ_FIELD_NAMES.question, question);
    formData.append(FAQ_FIELD_NAMES.answer, answer);
  }
  return formData;
}

describe("readFaqPairs", () => {
  it("keeps every pair in order", () => {
    expect(
      readFaqPairs(
        formWith([
          ["Q1", "A1"],
          ["Q2", "A2"],
        ]),
      ),
    ).toEqual([
      { question: "Q1", answer: "A1" },
      { question: "Q2", answer: "A2" },
    ]);
  });
});

describe("faqPairsSchema", () => {
  const schema = faqPairsSchema(3);

  it("trims and drops fully empty pairs", () => {
    expect(
      schema.parse([
        { question: "  Are they waterproof? ", answer: " Yes. " },
        { question: " ", answer: "" },
      ]),
    ).toEqual([{ question: "Are they waterproof?", answer: "Yes." }]);
  });

  it("refuses a half-filled pair", () => {
    expect(schema.safeParse([{ question: "Q", answer: " " }]).success).toBe(
      false,
    );
  });

  it("refuses long text and too many pairs", () => {
    const long = "x".repeat(FAQ_LIMITS.answer + 1);
    expect(schema.safeParse([{ question: "Q", answer: long }]).success).toBe(
      false,
    );
    const four = Array.from({ length: 4 }, () => ({
      question: "Q",
      answer: "A",
    }));
    expect(schema.safeParse(four).success).toBe(false);
  });
});

describe("readStoredFaq", () => {
  it("reads pairs and treats anything else as no FAQ", () => {
    expect(readStoredFaq([{ question: "Q", answer: "A" }])).toEqual([
      { question: "Q", answer: "A" },
    ]);
    expect(readStoredFaq(null)).toEqual([]);
    expect(readStoredFaq({ question: "Q" })).toEqual([]);
    expect(readStoredFaq([{ question: "Q" }])).toEqual([]);
  });
});
