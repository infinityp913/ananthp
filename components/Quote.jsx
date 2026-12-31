import styles from "@/styles/mosaic.module.css";

const colors = {
  meadow: "bg-meadow text-ink",
  sky: "bg-sky text-ink",
  dusk: "bg-dusk text-ink",
  forest: "bg-forest text-tile",
};

// One line per page, in the rail.
export function Quote({ by, color, children }) {
  return (
    <figure className={`${styles.quote} ${colors[color]}`}>
      <blockquote>{children}</blockquote>
      <figcaption>{by}</figcaption>
    </figure>
  );
}
