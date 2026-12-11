import Link from "next/link";
import { SALES_CALENDAR } from "@/lib/constants/sales-calendar";
import { buttonClass } from "@/components/ui/button-styles";
import PageTitle, { PageLead } from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";

export default function SalesCalendarPage() {
  return (
    <SitePage width="column">
      <PageTitle>US Sales Calendar</PageTitle>
      <PageLead>
        The biggest shopping seasons of the year, and where to find the best
        deals for each.
      </PageLead>

      <div className="mt-8 flex flex-col gap-4">
        {SALES_CALENDAR.map((event) => (
          <div
            key={event.slug}
            className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <span className="font-mono text-xs uppercase tracking-wide text-coupon-dark">
                {event.period}
              </span>
              <h2 className="font-display text-lg font-bold text-ink">
                {event.name}
              </h2>
              <p className="mt-1 text-sm text-ink/70">{event.description}</p>
            </div>

            <Link
              href={event.linkHref}
              className={buttonClass("outline", "md", "shrink-0")}
            >
              {event.linkLabel}
            </Link>
          </div>
        ))}
      </div>
    </SitePage>
  );
}
