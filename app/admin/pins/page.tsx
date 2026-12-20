import type { Metadata } from "next";
import { getPublishedGuides } from "@/lib/guides";
import { SITE_URL } from "@/lib/constants/site";
import {
  PIN_SIZE,
  PIN_VARIANTS,
  pinDestinationUrl,
  pinImagePath,
} from "@/lib/pins";
import AdminPage from "@/components/admin/AdminPage";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CopyButton from "@/components/admin/CopyButton";
import PinPhotoCheck from "@/components/admin/PinPhotoCheck";

export const metadata: Metadata = {
  title: "Pins",
};

/** The previews are the real pins, shown at a fifth of their size */
const PREVIEW_SCALE = 5;

export default async function AdminPinsPage() {
  const guides = await getPublishedGuides();

  return (
    <AdminPage width="wide">
      <AdminPageHeader
        title="Pins"
        count={guides.length}
        description="Pinterest pins of published guides. Copy the picture address (Media URL) and the link with Pinterest tracking. Add ?title=, ?sub=, ?tag=, ?items=1,3,5,7 or ?item=2 to the picture address for fresh variants."
      />

      <ul className="flex flex-col gap-4">
        {guides.map((guide) => (
          <li
            key={guide.slug}
            className="flex flex-wrap gap-6 rounded-lg border border-line bg-white p-4"
          >
            <div className="flex min-w-60 flex-1 flex-col gap-3">
              <p className="font-medium text-ink">{guide.title}</p>
              <CopyButton
                text={pinDestinationUrl(SITE_URL, guide.slug)}
                label="Copy link"
              />
              <PinPhotoCheck slug={guide.slug} />
            </div>

            {PIN_VARIANTS.map((variant) => {
              const path = pinImagePath(guide.slug, variant);
              return (
                <div key={variant} className="flex flex-col items-start gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- the pin itself, already a finished PNG: next/image would only draw it again */}
                  <img
                    src={path}
                    alt={`${variant} pin of ${guide.title}`}
                    width={PIN_SIZE.width / PREVIEW_SCALE}
                    height={PIN_SIZE.height / PREVIEW_SCALE}
                    loading="lazy"
                    decoding="async"
                    className="rounded border border-line bg-paper"
                  />
                  <CopyButton
                    text={`${SITE_URL}${path}`}
                    label={`Copy ${variant} URL`}
                  />
                </div>
              );
            })}
          </li>
        ))}
      </ul>
    </AdminPage>
  );
}
