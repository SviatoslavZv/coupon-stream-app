import type { CheckResult } from "@/lib/guide-checklist";
import { pluralize } from "@/lib/utils";

/** The pre-publish checklist: green ticks and warnings, never a blocker */
export default function GuideChecklist({
  results,
}: {
  results: CheckResult[];
}) {
  const problems = results.filter((result) => !result.ok).length;

  return (
    <details
      open={problems > 0}
      className={`mb-6 rounded-2xl border p-4 ${problems > 0 ? "border-amber-300 bg-amber-50" : "border-green-200 bg-green-50"}`}
    >
      <summary className="cursor-pointer text-sm font-semibold text-ink">
        Before publishing:{" "}
        {problems > 0
          ? `${pluralize(problems, "thing")} to look at`
          : "all good"}
        <span className="ml-2 text-xs font-normal text-ink/50">(as saved)</span>
      </summary>
      <ul className="mt-3 flex flex-col gap-1 text-sm">
        {results.map((result) => (
          <li
            key={result.id}
            className={result.ok ? "text-green-800" : "text-amber-800"}
          >
            {result.ok ? "✓" : "⚠"} {result.text}
          </li>
        ))}
      </ul>
    </details>
  );
}
