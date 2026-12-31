import Image from "next/image";
import styles from "@/styles/mosaic.module.css";

const screens = [
  ["new-course", "Pomelo asking what you want to learn"],
  ["quiz", "A Pomelo lesson on spacetime curvature with a fill-in-the-blank"],
  [
    "personalization",
    "Pomelo asking which black hole concepts you already know",
  ],
  ["pacing", "Choosing course depth, minutes a day and tone in Pomelo"],
];

// The otter and app screens from learnpomelo.com. Needs a `mint` tile and an `art` box around it.
export function PomeloArt() {
  return (
    <>
      <Image
        src="/projects/pomelo/otter.webp"
        alt="Pomelo's otter mascot waving, with a pomelo on its head"
        width={720}
        height={720}
        className={styles.otter}
        priority
      />
      {screens.map(([name, alt]) => (
        <Image
          key={name}
          src={`/projects/pomelo/${name}.webp`}
          alt={alt}
          width={600}
          height={1258}
          className={styles.screen}
          sizes="(max-width: 620px) 25vw, 14vw"
        />
      ))}
    </>
  );
}
