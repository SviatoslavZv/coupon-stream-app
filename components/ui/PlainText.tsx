// components/ui/PlainText.tsx

// Shows text in our plain format (lib/plain-text.ts): subheadings, paragraphs and
// lists. Every piece is a React text child, so "<", ">" and "&" are shown as
// characters: text from the admin can never turn into HTML on the page.

import { parsePlainText } from "@/lib/plain-text";

export default function PlainText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-3 text-base leading-relaxed text-ink/80">
      {parsePlainText(text).map((block, index) => {
        if (block.kind === "heading") {
          return (
            <h3
              key={index}
              className="mt-3 font-display text-lg font-bold text-ink first:mt-0"
            >
              {block.text}
            </h3>
          );
        }
        if (block.kind === "list") {
          return (
            <ul key={index} className="flex list-disc flex-col gap-1 pl-6">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{item}</li>
              ))}
            </ul>
          );
        }
        return <p key={index}>{block.text}</p>;
      })}
    </div>
  );
}
