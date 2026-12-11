import type { ReactNode } from "react";

/** A centred full-page message: the 404 page and the error page share this frame. */
export default function MessagePage({
  badge,
  title,
  text,
  actions,
  children,
}: {
  /** The big word above the title: "404", "Oops". */
  badge: string;
  title: string;
  text: ReactNode;
  /** Buttons under the text. */
  actions: ReactNode;
  /** Anything under the buttons, like an error ID. */
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl animate-fade-in-up flex-col items-center justify-center px-4 text-center">
      <span className="font-display text-6xl font-black text-coupon-dark">
        {badge}
      </span>
      <h1 className="mt-4 font-display text-2xl font-black text-ink">
        {title}
      </h1>
      <p className="mt-2 text-ink/70">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
      {children}
    </div>
  );
}
