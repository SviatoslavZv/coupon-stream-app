import Link from "next/link";
import MessagePage from "@/components/layout/MessagePage";
import { buttonClass } from "@/components/ui/button-styles";

/** The 404 message itself, without header and footer: each not-found file decides its own frame. */
export default function NotFoundContent() {
  return (
    <MessagePage
      badge="404"
      title="Looks like this deal expired"
      text="We couldn't find the page you were looking for. It may have moved, or the offer may no longer be available."
      actions={
        <>
          <Link href="/" className={buttonClass("primary")}>
            Back to Homepage
          </Link>
          <Link href="/stores" className={buttonClass("outline")}>
            Browse All Stores
          </Link>
        </>
      }
    />
  );
}
