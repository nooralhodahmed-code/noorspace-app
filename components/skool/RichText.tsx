import type { ReactNode } from "react";

const LINK_PATTERN = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
const LINK_EXACT = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/;

export default function RichText({ text }: { text: string }) {
  if (!text) return null;

  const parts = text.split(LINK_PATTERN);

  return (
    <>
      {parts.map((part, index): ReactNode => {
        const match = part.match(LINK_EXACT);
        if (match) {
          return (
            <a
              key={index}
              href={match[2]}
              target="_blank"
              rel="noreferrer"
              className="text-link underline-offset-2 hover:underline"
              onClick={(event) => event.stopPropagation()}
            >
              {match[1]}
            </a>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}
