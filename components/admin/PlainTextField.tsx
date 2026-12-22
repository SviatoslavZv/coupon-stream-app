"use client";

// components/admin/PlainTextField.tsx

// A textarea for our plain-text format (lib/plain-text.ts) with a live counter:
// words against the length we aim for, characters against the hard limit.
// Used for the guide's "How to choose" and the store's "About".

import { useState } from "react";
import { countWords } from "@/lib/utils";
import { FIELD_CLASS, LABEL_CLASS } from "@/components/admin/form-styles";

export const PLAIN_TEXT_FORMAT_HINT =
  "Plain text: an empty line between paragraphs, «### » starts a subheading, «- » starts a list item.";

export default function PlainTextField({
  name,
  label,
  initialValue,
  maxLength,
  recommendedWords,
  rows,
  placeholder,
  where,
}: {
  name: string;
  label: string;
  initialValue: string | null | undefined;
  maxLength: number;
  recommendedWords: { min: number; max: number };
  rows: number;
  placeholder: string;
  /** Where the text appears on the site, for the hint under the field */
  where: string;
}) {
  const [value, setValue] = useState(initialValue ?? "");
  const words = countWords(value);
  const isTooLong = value.length > maxLength;
  const isInRange =
    words >= recommendedWords.min && words <= recommendedWords.max;

  return (
    <div>
      <label htmlFor={name} className={LABEL_CLASS}>
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={FIELD_CLASS}
      />
      <p
        className={`mt-1 text-xs ${
          isTooLong
            ? "text-coupon"
            : isInRange
              ? "text-green-700"
              : "text-ink/50"
        }`}
      >
        {words} words · aim for {recommendedWords.min}–{recommendedWords.max} ·{" "}
        {value.length}/{maxLength} characters. {where} {PLAIN_TEXT_FORMAT_HINT}
      </p>
    </div>
  );
}
