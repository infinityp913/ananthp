import Head from "next/head";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { Card } from "@/components/Card";
import { formatDate } from "@/lib/formatDate";
import styles from "@/styles/mosaic.module.css";

export default function NotePage({ note }) {
  return (
    <>
      <Head>
        <title>{`${note.title} | Ananth Preetham`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {note.description && (
          <meta name="description" content={note.description} />
        )}
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <PageShell
        aside={
          <>
            <Link
              href="/notes"
              className="inline-flex min-h-[44px] items-center text-ink underline decoration-faint underline-offset-[3px] hover:decoration-ink"
            >
              All notes
            </Link>
            <div className="flex flex-col items-start gap-1 text-[15px] text-muted">
              {note.date && (
                <time dateTime={note.date}>{formatDate(note.date)}</time>
              )}
              {note.updated && note.updated !== note.date && (
                <span>updated {formatDate(note.updated)}</span>
              )}
              <span>{note.readingTime} min read</span>
              {note.tags.map((t) => (
                <Link
                  key={t}
                  href={`/notes?tag=${encodeURIComponent(t)}`}
                  className="hover:text-ink transition-colors"
                >
                  #{t}
                </Link>
              ))}
            </div>
          </>
        }
      >
        <div className={styles.read}>
          <h1 className={styles.noteTitle}>{note.title}</h1>
          <article
            className="note-content"
            dangerouslySetInnerHTML={{ __html: note.html }}
          />

          {note.backlinks.length > 0 && (
            <Card className="mt-14">
              <h2 className={`${styles.heading} mb-2`}>Linked from</h2>
              <ul className="list-none space-y-1">
                {note.backlinks.map((b) => (
                  <li key={b.slug}>
                    <Link
                      href={`/notes/${b.slug}`}
                      className="inline-flex min-h-[44px] items-center text-body hover:text-ink transition-colors"
                    >
                      {b.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </PageShell>
    </>
  );
}

export async function getStaticPaths() {
  const { getAllNotes } = await import("@/lib/notes");
  return {
    paths: getAllNotes().map((n) => ({ params: { slug: n.slug } })),
    fallback: false,
  };
}

export async function getStaticProps({ params }) {
  const { getAllNotes } = await import("@/lib/notes");
  const note = getAllNotes().find((n) => n.slug === params.slug);
  return { props: { note } };
}
