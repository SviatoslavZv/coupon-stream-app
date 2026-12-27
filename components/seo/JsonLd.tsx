import { safeJsonLd } from "@/lib/json-ld";

/** One JSON-LD block; the caller builds the object, this only prints it safely */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(data) }}
    />
  );
}
