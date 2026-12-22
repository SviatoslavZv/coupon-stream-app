// lib/schemas/faq.ts

// Questions and answers written in the admin (guides now, stores next): how the
// form sends them, how they are checked, and how they are read back from the
// database. Stored as a jsonb array of {question, answer} on the row itself.

import { z } from "zod";
import type { Json } from "@/types/supabase";
import type { FaqItem } from "@/lib/constants/faq";

export const FAQ_LIMITS = { question: 150, answer: 600 } as const;

/** The names of the repeated form fields: one pair of inputs per question */
export const FAQ_FIELD_NAMES = {
  question: "faqQuestion",
  answer: "faqAnswer",
} as const;

/**
 * The pairs as the form sent them, in order. FormData keeps repeated names, but
 * Object.fromEntries keeps only the last one, so the pairs are read here.
 */
export function readFaqPairs(formData: FormData): FaqItem[] {
  const questions = formData.getAll(FAQ_FIELD_NAMES.question);
  const answers = formData.getAll(FAQ_FIELD_NAMES.answer);
  return questions.map((question, index) => ({
    question: typeof question === "string" ? question : "",
    answer: typeof answers[index] === "string" ? answers[index] : "",
  }));
}

/**
 * Checks the pairs from the form: spaces trimmed, fully empty pairs dropped
 * (an "Add question" pressed by mistake), a half-filled pair is an error, and
 * there can be at most `max` pairs.
 */
export function faqPairsSchema(max: number) {
  const pair = z.object({
    question: z.string().trim(),
    answer: z.string().trim(),
  });

  return z
    .array(pair)
    .transform((pairs) =>
      pairs.filter((item) => item.question !== "" || item.answer !== ""),
    )
    .refine(
      (pairs) => pairs.every((item) => item.question && item.answer),
      "Each FAQ question needs an answer, and each answer a question",
    )
    .refine(
      (pairs) =>
        pairs.every((item) => item.question.length <= FAQ_LIMITS.question),
      `FAQ questions must be ${FAQ_LIMITS.question} characters or less`,
    )
    .refine(
      (pairs) => pairs.every((item) => item.answer.length <= FAQ_LIMITS.answer),
      `FAQ answers must be ${FAQ_LIMITS.answer} characters or less`,
    )
    .refine((pairs) => pairs.length <= max, `At most ${max} FAQ questions`);
}

const StoredFaqSchema = z
  .array(
    z.object({
      question: z.string().trim().min(1),
      answer: z.string().trim().min(1),
    }),
  )
  .catch([]);

/**
 * The faq column as the site reads it. Forgiving: anything that is not a list of
 * question/answer pairs shows as no FAQ, never as a broken page.
 */
export function readStoredFaq(value: Json | null | undefined): FaqItem[] {
  return StoredFaqSchema.parse(value ?? []);
}
