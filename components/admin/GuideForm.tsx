"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/types";
import {
  GUIDE_FAQ_MAX,
  GUIDE_FAQ_RECOMMENDED,
  HOW_TO_CHOOSE_MAX,
  HOW_TO_CHOOSE_RECOMMENDED_WORDS,
  INTRO_RECOMMENDED_WORDS,
  META_DESCRIPTION_MAX,
} from "@/lib/constants/guides";
import FaqFields from "@/components/admin/FaqFields";
import { SALES_CALENDAR } from "@/lib/constants/sales-calendar";
import { CATEGORIES, GENDERS } from "@/lib/constants/taxonomy";
import type { GuideFormValues } from "@/lib/admin-guides";
import { countWords, slugify } from "@/lib/utils";
import {
  FIELD_CLASS,
  LABEL_CLASS,
  FORM_ERROR_CLASS,
  FIELD_ERROR_CLASS,
  CHECKBOX_LABEL_CLASS,
} from "@/components/admin/form-styles";
import { buttonClass } from "@/components/ui/button-styles";
import { useGuideEditor } from "@/components/admin/GuideEditorContext";

function unsavedCommentsWarning(count: number): string {
  const comments =
    count === 1 ? "1 item comment is" : `${count} item comments are`;
  return `${comments} not saved and will be lost. Save the guide anyway?`;
}

export default function GuideForm({
  action,
  initialValues,
}: {
  action: (
    prevState: FormState | null,
    formData: FormData,
  ) => Promise<FormState>;
  initialValues?: GuideFormValues;
}) {
  const [state, formAction, isPending] = useActionState(action, null);
  const { unsavedComments } = useGuideEditor();

  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [slug, setSlug] = useState(initialValues?.slug ?? "");
  const [isSlugTouched, setIsSlugTouched] = useState(Boolean(initialValues));
  const [intro, setIntro] = useState(initialValues?.intro ?? "");
  const [metaDescription, setMetaDescription] = useState(
    initialValues?.metaDescription ?? "",
  );

  const introWords = countWords(intro);
  const isIntroInRange =
    introWords >= INTRO_RECOMMENDED_WORDS.min &&
    introWords <= INTRO_RECOMMENDED_WORDS.max;
  const isMetaTooLong = metaDescription.length > META_DESCRIPTION_MAX;

  const [howToChoose, setHowToChoose] = useState(
    initialValues?.howToChoose ?? "",
  );
  const howToChooseWords = countWords(howToChoose);
  const isHowToChooseInRange =
    howToChooseWords >= HOW_TO_CHOOSE_RECOMMENDED_WORDS.min &&
    howToChooseWords <= HOW_TO_CHOOSE_RECOMMENDED_WORDS.max;
  const isHowToChooseTooLong = howToChoose.length > HOW_TO_CHOOSE_MAX;

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!isSlugTouched) {
      setSlug(slugify(value));
    }
  }

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        // Item comments have their own Save buttons: saving the guide does not save them
        if (
          unsavedComments > 0 &&
          !confirm(unsavedCommentsWarning(unsavedComments))
        ) {
          e.preventDefault();
        }
      }}
      className="flex flex-col gap-4"
    >
      {initialValues && (
        <input type="hidden" name="id" value={initialValues.id} />
      )}

      {state?.error && <div className={FORM_ERROR_CLASS}>{state.error}</div>}

      <div>
        <label htmlFor="title" className={LABEL_CLASS}>
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          placeholder="Men's Winter Boots Under $80"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <label htmlFor="slug" className={LABEL_CLASS}>
          Slug
        </label>
        <div className="flex items-center gap-1 text-sm text-ink/50">
          <span className="shrink-0">/guides/</span>
          <input
            id="slug"
            name="slug"
            type="text"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setIsSlugTouched(true);
            }}
            className={FIELD_CLASS}
          />
        </div>
        {initialValues?.isPublished && slug !== initialValues.slug && (
          <p className={FIELD_ERROR_CLASS}>
            Changing the slug of a published guide breaks existing links to it.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="intro" className={LABEL_CLASS}>
          Intro
        </label>
        <textarea
          id="intro"
          name="intro"
          required
          rows={8}
          placeholder="Who this guide is for, how the picks were chosen, what to look for…"
          value={intro}
          onChange={(e) => setIntro(e.target.value)}
          className={FIELD_CLASS}
        />
        <p
          className={`mt-1 text-xs ${isIntroInRange ? "text-green-700" : "text-ink/50"}`}
        >
          {introWords} words · aim for {INTRO_RECOMMENDED_WORDS.min}–
          {INTRO_RECOMMENDED_WORDS.max}. Separate paragraphs with an empty line.
        </p>
      </div>

      <div>
        <label htmlFor="metaDescription" className={LABEL_CLASS}>
          Meta description (optional)
        </label>
        <textarea
          id="metaDescription"
          name="metaDescription"
          rows={2}
          placeholder="Leave empty to use the start of the intro"
          value={metaDescription}
          onChange={(e) => setMetaDescription(e.target.value)}
          className={FIELD_CLASS}
        />
        <p
          className={`mt-1 text-xs ${isMetaTooLong ? "text-coupon" : "text-ink/50"}`}
        >
          {metaDescription.length}/{META_DESCRIPTION_MAX} characters
        </p>
      </div>

      <div>
        <label htmlFor="howToChoose" className={LABEL_CLASS}>
          How to choose (optional)
        </label>
        <textarea
          id="howToChoose"
          name="howToChoose"
          rows={12}
          placeholder={
            "### Waterproof or water-resistant?\nA short paragraph…\n\n- A list item\n- Another item"
          }
          value={howToChoose}
          onChange={(e) => setHowToChoose(e.target.value)}
          className={FIELD_CLASS}
        />
        <p
          className={`mt-1 text-xs ${
            isHowToChooseTooLong
              ? "text-coupon"
              : isHowToChooseInRange
                ? "text-green-700"
                : "text-ink/50"
          }`}
        >
          {howToChooseWords} words · aim for{" "}
          {HOW_TO_CHOOSE_RECOMMENDED_WORDS.min}–
          {HOW_TO_CHOOSE_RECOMMENDED_WORDS.max} · {howToChoose.length}/
          {HOW_TO_CHOOSE_MAX} characters. Shown under the products. Plain text:
          an empty line between paragraphs, «### » starts a subheading, «- »
          starts a list item.
        </p>
      </div>

      <FaqFields
        initialItems={initialValues?.faq}
        max={GUIDE_FAQ_MAX}
        hint={`Shown under "How to choose". Aim for ${GUIDE_FAQ_RECOMMENDED.min}–${GUIDE_FAQ_RECOMMENDED.max} questions shoppers really ask.`}
      />

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label htmlFor="category" className={LABEL_CLASS}>
            Category
          </label>
          <select
            id="category"
            name="category"
            defaultValue={initialValues?.category ?? ""}
            className={FIELD_CLASS}
          >
            <option value="">None</option>
            {CATEGORIES.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="gender" className={LABEL_CLASS}>
            Gender
          </label>
          <select
            id="gender"
            name="gender"
            defaultValue={initialValues?.gender ?? ""}
            className={FIELD_CLASS}
          >
            <option value="">None</option>
            {GENDERS.map((gender) => (
              <option key={gender.slug} value={gender.slug}>
                {gender.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="eventSlug" className={LABEL_CLASS}>
            Event
          </label>
          <select
            id="eventSlug"
            name="eventSlug"
            defaultValue={initialValues?.eventSlug ?? ""}
            className={FIELD_CLASS}
          >
            <option value="">None</option>
            {SALES_CALENDAR.map((event) => (
              <option key={event.slug} value={event.slug}>
                {event.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className={CHECKBOX_LABEL_CLASS}>
        <input
          type="checkbox"
          name="isPublished"
          defaultChecked={initialValues?.isPublished ?? false}
          className="h-4 w-4 accent-coupon"
        />
        Published (visible on the site)
      </label>

      <button
        type="submit"
        disabled={isPending}
        className={buttonClass("primary", "lg", "self-start")}
      >
        {isPending
          ? "Saving…"
          : initialValues
            ? "Save Changes"
            : "Create Guide"}
      </button>
    </form>
  );
}
