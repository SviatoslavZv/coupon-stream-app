"use client";

// components/admin/PageTextForm.tsx
//
// The editorial text of one page (lib/page-texts.ts): intro, main text and,
// where the page has one, its FAQ. Limits and advice come from the page's spec.

import { useActionState } from "react";
import type { FormState } from "@/types";
import type { FaqItem } from "@/lib/constants/faq";
import type { PageTextSpec } from "@/lib/page-texts";
import { FORM_ERROR_CLASS } from "@/components/admin/form-styles";
import { buttonClass } from "@/components/ui/button-styles";
import PlainTextField from "@/components/admin/PlainTextField";
import FaqFields from "@/components/admin/FaqFields";

export default function PageTextForm({
  action,
  spec,
  initialValues,
}: {
  action: (
    prevState: FormState | null,
    formData: FormData,
  ) => Promise<FormState>;
  /** Plain data only: the spec crosses from the server page to this client form */
  spec: PageTextSpec;
  initialValues: { intro: string | null; body: string | null; faq: FaqItem[] };
}) {
  const [state, formAction, isPending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {state?.error && <div className={FORM_ERROR_CLASS}>{state.error}</div>}
      <input type="hidden" name="key" value={spec.key} />

      <p className="rounded-xl border border-line bg-paper p-4 text-sm text-ink/80">
        {spec.advice}
      </p>

      <PlainTextField
        name="intro"
        label="Intro (optional)"
        initialValue={initialValues.intro}
        maxLength={spec.intro.max}
        recommendedWords={spec.intro.words}
        rows={3}
        placeholder="One or two sentences under the page title…"
        where="Shown under the page title."
      />

      <PlainTextField
        name="body"
        label="Text (optional)"
        initialValue={initialValues.body}
        maxLength={spec.body.max}
        recommendedWords={spec.body.words}
        rows={14}
        placeholder={"### A subheading\n\nA paragraph…"}
        where="The main text of the page."
      />

      {spec.faqMax > 0 && (
        <FaqFields
          initialItems={initialValues.faq}
          max={spec.faqMax}
          hint={`Up to ${spec.faqMax} questions, shown as a FAQ with search-engine markup.`}
        />
      )}

      <button
        type="submit"
        disabled={isPending}
        className={buttonClass("primary", "lg", "self-start")}
      >
        {isPending ? "Saving…" : "Save Text"}
      </button>
    </form>
  );
}
