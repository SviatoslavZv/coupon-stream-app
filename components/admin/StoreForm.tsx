"use client";

import { useActionState, useState, useRef, useEffect } from "react";
import type { FormState } from "@/types";
import { slugify, extractDomain, faviconUrl, isHttpsUrl } from "@/lib/utils";
import {
  FIELD_CLASS,
  LABEL_CLASS,
  FORM_ERROR_CLASS,
} from "@/components/admin/form-styles";
import { buttonClass } from "@/components/ui/button-styles";
import ExternalImage from "@/components/ui/ExternalImage";
import FaqFields from "@/components/admin/FaqFields";
import PlainTextField from "@/components/admin/PlainTextField";
import {
  STORE_ABOUT_MAX,
  STORE_ABOUT_RECOMMENDED_WORDS,
  STORE_FAQ_MAX,
  type FaqItem,
} from "@/lib/constants/faq";

interface StoreFormValues {
  id?: string;
  slug?: string;
  name?: string;
  logoUrl?: string;
  websiteUrl?: string | null;
  affiliateLink?: string | null;
  bannerUrl?: string | null;
  bannerLink?: string | null;
  bannerWidth?: number | null;
  bannerHeight?: number | null;
  about?: string | null;
  faq?: FaqItem[];
}

/** The banner's real size, read from its preview; null until the preview loads. */
interface BannerSize {
  width: number;
  height: number;
}

export default function StoreForm({
  action,
  initialValues,
}: {
  action: (
    prevState: FormState | null,
    formData: FormData,
  ) => Promise<FormState>;
  initialValues?: StoreFormValues;
}) {
  const [state, formAction, isPending] = useActionState(action, null);

  const isEditing = Boolean(initialValues?.id);

  const [name, setName] = useState(initialValues?.name ?? "");
  const [slug, setSlug] = useState(initialValues?.slug ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initialValues?.websiteUrl ?? "");
  const [logoUrl, setLogoUrl] = useState(initialValues?.logoUrl ?? "");
  const [bannerUrl, setBannerUrl] = useState(initialValues?.bannerUrl ?? "");
  const [bannerSize, setBannerSize] = useState<BannerSize | null>(
    initialValues?.bannerWidth && initialValues.bannerHeight
      ? {
          width: initialValues.bannerWidth,
          height: initialValues.bannerHeight,
        }
      : null,
  );
  const [bannerFailed, setBannerFailed] = useState(false);

  const [isSlugTouched, setIsSlugTouched] = useState(isEditing);
  const [isLogoTouched, setIsLogoTouched] = useState(isEditing);
  const [showSlugField, setShowSlugField] = useState(false);
  const [showLogoField, setShowLogoField] = useState(false);

  const slugFieldRef = useRef<HTMLDivElement>(null);
  const logoFieldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as HTMLElement;

      // Don't collapse the fields when the click lands on the submit button:
      // let the form submit with the value already typed, in a single click
      if (target.closest('button[type="submit"]')) {
        return;
      }

      if (
        showSlugField &&
        slugFieldRef.current &&
        !slugFieldRef.current.contains(target)
      ) {
        setShowSlugField(false);
      }
      if (
        showLogoField &&
        logoFieldRef.current &&
        !logoFieldRef.current.contains(target)
      ) {
        setShowLogoField(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showSlugField, showLogoField]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!isSlugTouched) {
      setSlug(slugify(value));
    }
  };

  // A new address means a new picture: forget the old size until the preview measures it
  const handleBannerUrlChange = (value: string) => {
    setBannerUrl(value);
    setBannerSize(null);
    setBannerFailed(false);
  };

  const trimmedBannerUrl = bannerUrl.trim();
  const showBannerPreview = isHttpsUrl(trimmedBannerUrl);

  const handleWebsiteUrlChange = (value: string) => {
    setWebsiteUrl(value);
    if (!isLogoTouched) {
      const domain = extractDomain(value);
      if (domain) {
        setLogoUrl(faviconUrl(domain));
      }
    }
  };

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {initialValues?.id && (
        <input type="hidden" name="id" value={initialValues.id} />
      )}

      {state?.error && <div className={FORM_ERROR_CLASS}>{state.error}</div>}

      <div>
        <label htmlFor="name" className={LABEL_CLASS}>
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          placeholder="Nike"
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
          className={FIELD_CLASS}
        />
      </div>

      <div ref={slugFieldRef}>
        {showSlugField ? (
          <div>
            <label htmlFor="slug" className={LABEL_CLASS}>
              URL Slug
            </label>
            <input
              id="slug"
              name="slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setIsSlugTouched(true);
              }}
              className={FIELD_CLASS}
            />
          </div>
        ) : (
          <>
            <input type="hidden" name="slug" value={slug} />
            <button
              type="button"
              onClick={() => setShowSlugField(true)}
              className="self-start text-xs font-medium text-ink/40 underline hover:text-ink"
            >
              Customize URL slug ({slug || "auto-generated"})
            </button>
          </>
        )}
      </div>

      <div>
        <label htmlFor="websiteUrl" className={LABEL_CLASS}>
          Website URL
        </label>
        <input
          id="websiteUrl"
          name="websiteUrl"
          type="text"
          placeholder="https://www.nike.com"
          value={websiteUrl ?? ""}
          onChange={(e) => handleWebsiteUrlChange(e.target.value)}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-ink">Logo</p>
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <ExternalImage
              src={logoUrl}
              alt="Logo preview"
              className="h-10 w-10 shrink-0 rounded-full border border-line bg-paper object-contain p-1"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dashed border-line text-xs text-ink/30">
              ?
            </div>
          )}
          <p className="text-xs text-ink/60">
            {websiteUrl
              ? "Fetched automatically from the website above."
              : "Add a website URL to fetch a logo automatically."}
          </p>
        </div>

        <div ref={logoFieldRef}>
          {showLogoField ? (
            <>
              <input
                id="logoUrl"
                name="logoUrl"
                type="text"
                required
                value={logoUrl}
                onChange={(e) => {
                  setLogoUrl(e.target.value);
                  setIsLogoTouched(true);
                }}
                className={`mt-2 ${FIELD_CLASS}`}
              />
              <button
                type="button"
                onClick={() => {
                  const domain = extractDomain(websiteUrl);
                  if (domain) {
                    setLogoUrl(faviconUrl(domain));
                  }
                  setIsLogoTouched(false);
                  setShowLogoField(false);
                }}
                className="mt-1 text-xs font-medium text-ink/40 underline hover:text-ink"
              >
                Reset to automatic favicon
              </button>
            </>
          ) : (
            <>
              <input type="hidden" name="logoUrl" value={logoUrl} />
              <button
                type="button"
                onClick={() => setShowLogoField(true)}
                className="mt-1 text-xs font-medium text-ink/40 underline hover:text-ink"
              >
                Change logo manually
              </button>
            </>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="affiliateLink" className={LABEL_CLASS}>
          Affiliate Link (leave empty until approved)
        </label>
        <input
          id="affiliateLink"
          name="affiliateLink"
          type="text"
          placeholder="https://www.awin1.com/..."
          defaultValue={initialValues?.affiliateLink ?? ""}
          className={FIELD_CLASS}
        />
      </div>

      <div className="border-t border-line pt-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink/40">
          Desktop Banner (optional)
        </p>

        <div className="flex flex-col gap-4">
          <div>
            <label htmlFor="bannerUrl" className={LABEL_CLASS}>
              Banner Image URL
            </label>
            <input
              id="bannerUrl"
              name="bannerUrl"
              type="text"
              placeholder="https://www.awltovhc.com/image-..."
              value={bannerUrl}
              onChange={(e) => handleBannerUrlChange(e.target.value)}
              className={FIELD_CLASS}
            />

            {/* Measured here once and saved, so the store page can reserve the banner's place */}
            <input
              type="hidden"
              name="bannerWidth"
              value={bannerSize?.width ?? ""}
            />
            <input
              type="hidden"
              name="bannerHeight"
              value={bannerSize?.height ?? ""}
            />

            {showBannerPreview && (
              <div className="mt-2">
                {/* key: a new address gets a fresh picture, not the old one's load state */}
                <ExternalImage
                  key={trimmedBannerUrl}
                  src={trimmedBannerUrl}
                  alt="Banner preview"
                  eager
                  onLoaded={(img) => {
                    const width = img.naturalWidth;
                    const height = img.naturalHeight;
                    if (width === 0 || height === 0) return;
                    // Keep the same object when the size is already known: a new one
                    // would redraw the form, and the redraw reports the loaded picture again
                    setBannerSize((current) =>
                      current?.width === width && current.height === height
                        ? current
                        : { width, height },
                    );
                  }}
                  onFailed={() => {
                    setBannerFailed(true);
                    setBannerSize(null);
                  }}
                  className="w-full rounded-lg border border-line"
                />
                <p className="mt-1 text-xs text-ink/60">
                  {bannerFailed
                    ? "The banner did not load: check the address. Its size is not saved."
                    : bannerSize
                      ? `Size: ${bannerSize.width} × ${bannerSize.height} px, saved with the store.`
                      : "Measuring the banner…"}
                </p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="bannerLink" className={LABEL_CLASS}>
              Banner Click-Through Link
            </label>
            <input
              id="bannerLink"
              name="bannerLink"
              type="text"
              placeholder="https://www.tkqlhce.com/click-..."
              defaultValue={initialValues?.bannerLink ?? ""}
              className={FIELD_CLASS}
            />
          </div>
        </div>
      </div>

      <PlainTextField
        name="about"
        label="About (optional)"
        initialValue={initialValues?.about}
        maxLength={STORE_ABOUT_MAX}
        recommendedWords={STORE_ABOUT_RECOMMENDED_WORDS}
        rows={6}
        placeholder="What the store sells, who it suits, what to know before ordering…"
        where="Shown as «About <Store>» above the store FAQ."
      />

      <FaqFields
        initialItems={initialValues?.faq}
        max={STORE_FAQ_MAX}
        hint="Questions about this store only, shown before the shared questions every store has."
      />

      <button
        type="submit"
        disabled={isPending}
        className={buttonClass("primary", "lg", "self-start")}
      >
        {isPending ? "Saving…" : isEditing ? "Save Changes" : "Create Store"}
      </button>
    </form>
  );
}
