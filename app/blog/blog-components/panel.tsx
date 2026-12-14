import type { ReactNode } from 'react';

/**
 * The house frame for anything interactive or tabular inside a post: listening examples, charts,
 * explorers. A white rounded-3xl frame with a 2px inner padding (p-2) that holds white
 * rounded-2xl cards. The title and description sit straight in the frame, not in a card.
 */
export default function BlogPanel({
  title,
  children,
  description,
  className = '',
}: {
  title?: string;
  /** Text under the title. Pass several <p> elements for separate lines. */
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <figure
      className={`not-prose my-8 flex flex-col gap-2 rounded-3xl border border-neutral-200 bg-white p-2 font-sans ${className}`}
    >
      {title && (
        <figcaption className="px-4 pt-3 pb-1">
          <h3 className="text-base font-semibold tracking-[-0.01em] text-black sm:text-lg">
            {title}
          </h3>
          {description && <div className="mt-1 text-sm/6 text-neutral-600">{description}</div>}
        </figcaption>
      )}
      {children}
    </figure>
  );
}

/** A white inset card inside a BlogPanel. */
export function BlogPanelCard({
  children,
  title,
  className = '',
}: {
  children: ReactNode;
  /** Small heading at the top of the card, such as a model or system name. */
  title?: string;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-neutral-200 bg-white p-4 ${className}`}>
      {title && (
        <h4 className="mb-3 text-sm font-medium tracking-[-0.015em] text-black">{title}</h4>
      )}
      {children}
    </div>
  );
}
