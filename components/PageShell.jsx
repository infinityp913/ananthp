import Image from "next/image";
import Link from "next/link";
import { Libre_Baskerville } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import styles from "@/styles/mosaic.module.css";

const libreBaskerville = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
});

// Inner pages share the home page's frame: the rail sits where the home intro tile does.
export function PageShell({ title, aside, children }) {
  return (
    <main
      className={`${styles.page} text-body`}
      style={{ "--serif": libreBaskerville.style.fontFamily }}
    >
      <header className={styles.rail}>
        <Link href="/" aria-label="Ananth Preetham" className="self-start">
          <Image
            src="/ananth.webp"
            alt=""
            width={144}
            height={144}
            priority
            className="rounded-lg"
          />
        </Link>
        <Navbar />
        {title && (
          <h1
            className={`mt-3 mb-2 font-bold text-ink ${libreBaskerville.className}`}
          >
            {title}
          </h1>
        )}
        {aside}
      </header>
      <div className={styles.body}>{children}</div>
    </main>
  );
}
