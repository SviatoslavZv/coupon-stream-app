"use client";

// components/admin/FaqFields.tsx

// Question/Answer pairs inside an admin form (guides now, stores next). Each pair
// is two plain inputs with repeated names (lib/schemas/faq.ts FAQ_FIELD_NAMES);
// the server action reads them in order with readFaqPairs. Add and Remove only
// change this list in the browser: nothing is saved until the form is saved.

import { useState } from "react";
import type { FaqItem } from "@/lib/constants/faq";
import { FAQ_FIELD_NAMES, FAQ_LIMITS } from "@/lib/schemas/faq";
import { FIELD_CLASS, LABEL_CLASS } from "@/components/admin/form-styles";
import { actionClass, buttonClass } from "@/components/ui/button-styles";

interface Pair extends FaqItem {
  /** A stable key for React: pairs move up when one above is removed */
  key: number;
}

function CharCount({ length, max }: { length: number; max: number }) {
  return (
    <span className={`text-xs ${length > max ? "text-coupon" : "text-ink/40"}`}>
      {length}/{max}
    </span>
  );
}

export default function FaqFields({
  initialItems = [],
  max,
  hint,
}: {
  initialItems?: readonly FaqItem[];
  /** The most pairs the database accepts */
  max: number;
  /** A short line under the title: how many questions we aim for */
  hint: string;
}) {
  const [nextKey, setNextKey] = useState(initialItems.length);
  const [pairs, setPairs] = useState<Pair[]>(() =>
    initialItems.map((item, index) => ({ ...item, key: index })),
  );

  function update(key: number, field: keyof FaqItem, value: string) {
    setPairs((current) =>
      current.map((pair) =>
        pair.key === key ? { ...pair, [field]: value } : pair,
      ),
    );
  }

  function add() {
    setPairs((current) => [
      ...current,
      { key: nextKey, question: "", answer: "" },
    ]);
    setNextKey((key) => key + 1);
  }

  function remove(key: number) {
    setPairs((current) => current.filter((pair) => pair.key !== key));
  }

  return (
    <fieldset className="rounded-2xl border border-line p-4">
      <legend className={`${LABEL_CLASS} px-1`}>FAQ (optional)</legend>
      <p className="mb-3 text-xs text-ink/50">
        {hint} Plain text only. Empty pairs are ignored.
      </p>

      <ol className="flex flex-col gap-4">
        {pairs.map((pair, index) => (
          <li key={pair.key} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-ink">
                {index + 1}. Question
              </span>
              <button
                type="button"
                onClick={() => remove(pair.key)}
                className={actionClass("danger")}
              >
                Remove
              </button>
            </div>
            <input
              type="text"
              name={FAQ_FIELD_NAMES.question}
              value={pair.question}
              onChange={(e) => update(pair.key, "question", e.target.value)}
              placeholder="Are these boots waterproof?"
              className={FIELD_CLASS}
            />
            <CharCount
              length={pair.question.length}
              max={FAQ_LIMITS.question}
            />
            <textarea
              name={FAQ_FIELD_NAMES.answer}
              rows={3}
              value={pair.answer}
              onChange={(e) => update(pair.key, "answer", e.target.value)}
              placeholder="The answer, in two or three sentences"
              className={FIELD_CLASS}
            />
            <CharCount length={pair.answer.length} max={FAQ_LIMITS.answer} />
          </li>
        ))}
      </ol>

      {pairs.length < max ? (
        <button
          type="button"
          onClick={add}
          className={buttonClass("outline", "sm", "mt-3")}
        >
          + Add question
        </button>
      ) : (
        <p className="mt-3 text-xs text-ink/50">
          {max} questions is the most a page can have.
        </p>
      )}
    </fieldset>
  );
}
