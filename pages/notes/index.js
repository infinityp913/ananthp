import { useEffect, useMemo, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { PageShell } from "@/components/PageShell";
import { Quote } from "@/components/Quote";
import { Card } from "@/components/Card";
import { formatDate } from "@/lib/formatDate";
import styles from "@/styles/mosaic.module.css";

export default function NotesPage({ notes = [] }) {
  const router = useRouter();
  const [tag, setTag] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const fromUrl = router?.query?.tag;
    if (typeof fromUrl === "string") setTag(fromUrl);
  }, [router?.query?.tag]);

  const tags = useMemo(() => {
    const counts = {};
    notes.forEach((n) =>
      n.tags.forEach((t) => (counts[t] = (counts[t] || 0) + 1)),
    );
    return Object.keys(counts).sort(
      (a, b) => counts[b] - counts[a] || a.localeCompare(b),
    );
  }, [notes]);

  const visible = notes.filter((n) => {
    if (tag && !n.tags.includes(tag)) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return [n.title, n.description, ...n.tags]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <>
      <Head>
        <title>Notes | Ananth Preetham</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Notes, ideas and things Ananth Preetham is learning."
        />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <PageShell
        title="Notes"
        aside={
          <>
            <p>Half-finished thoughts.</p>
            <Quote color="dusk" by="My rule for this page">
              A note does not have to be finished to be useful.
            </Quote>
          </>
        }
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes"
          aria-label="Search notes"
          className="w-full rounded-lg border border-line bg-tile px-4 py-3 text-base text-ink placeholder:text-muted focus:outline-none focus:border-ink"
        />

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 " aria-label="Filter by tag">
            {tags.map((t) => {
              const active = tag === t;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTag(active ? null : t)}
                  className={`text-[15px] rounded-full border min-h-[44px] px-4 transition-colors ${
                    active
                      ? "border-ink bg-ink text-tile"
                      : "border-line text-muted hover:text-ink"
                  }`}
                >
                  #{t}
                </button>
              );
            })}
          </div>
        )}

        {visible.length === 0 ? (
          <p className="text-muted">No notes here yet.</p>
        ) : (
          <ul className={styles.units}>
            {visible.map((note) => (
              <li key={note.slug}>
                <Card
                  as={Link}
                  href={`/notes/${note.slug}`}
                  interactive
                  className="flex h-full sm:min-h-[180px] flex-col justify-between gap-4"
                >
                  <div>
                    <h2 className={styles.heading}>{note.title}</h2>
                    {note.description && (
                      <p
                        className={`${styles.clamp} mt-2 text-[15px] text-muted`}
                      >
                        {note.description}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-3 text-sm text-muted">
                    {note.date && (
                      <time dateTime={note.date}>{formatDate(note.date)}</time>
                    )}
                    <span>{note.readingTime} min read</span>
                    {note.tags.map((t) => (
                      <span key={t}>#{t}</span>
                    ))}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </PageShell>
    </>
  );
}

export async function getStaticProps() {
  const { getAllNotes, toSummary } = await import("@/lib/notes");
  return { props: { notes: getAllNotes().map(toSummary) } };
}
