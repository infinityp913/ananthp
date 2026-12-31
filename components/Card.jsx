const base = "block rounded-lg border border-line bg-tile p-4";
const hover =
  "transition-colors hover:border-muted focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink";

// Shared card surface. Use `interactive` when the whole card is a link.
export function Card({
  as: Tag = "div",
  interactive = false,
  className = "",
  children,
  ...props
}) {
  return (
    <Tag
      className={`${base} ${interactive ? hover : ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </Tag>
  );
}
