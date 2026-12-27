// lib/schemas/page-texts.ts

import { z } from "zod";
import { optionalText } from "@/lib/schemas/common";
import { faqPairsSchema } from "@/lib/schemas/faq";
import type { PageTextSpec } from "@/lib/page-texts";

/** Plain text from a textarea: Windows line ends made "\n", empty made null, a length limit */
function plainText(label: string, max: number) {
  return optionalText
    .transform((value) => value?.replace(/\r\n?/g, "\n") ?? null)
    .refine((value) => value === null || value.length <= max, {
      message: `${label} must be ${max} characters or less`,
    });
}

/** The page text form, with the limits of the page it is for */
export function pageTextSchema(spec: PageTextSpec) {
  return z.object({
    intro: plainText("Intro", spec.intro.max),
    body: plainText("Text", spec.body.max),
    // The form sends the pairs as repeated fields (readFaqPairs); none means no FAQ
    faq: faqPairsSchema(spec.faqMax).default([]),
  });
}
