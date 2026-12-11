import type { ReactNode } from "react";

/**
 * Title of every admin page: the name, an optional item count, an optional
 * explanation under it, and action buttons or links on the right.
 */
export default function AdminPageHeader({
  title,
  count,
  description,
  children,
}: {
  title: string;
  count?: number;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black text-ink">
          {title}
          {count !== undefined && (
            <span className="ml-2 font-mono text-sm font-normal text-ink/50">
              ({count})
            </span>
          )}
        </h1>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
      {description && <p className="mt-2 text-sm text-ink/70">{description}</p>}
    </div>
  );
}
