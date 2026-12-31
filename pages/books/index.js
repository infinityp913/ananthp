import Head from "next/head";
import { PageShell } from "@/components/PageShell";
import { Quote } from "@/components/Quote";
import { Card } from "@/components/Card";
import { StarRating } from "@/components/StarRating";
import { currentlyReading } from "@/lib/books";
import styles from "@/styles/mosaic.module.css";

const onTheShelf = [{ title: "Ingenuity Gap", author: "Thomas Homer-Dixon" }];

const books = [
  { title: "Project Hail Mary", author: "Andy Weir", rating: 5 },
  { title: "Animal Farm", author: "George Orwell", rating: 4 },
  { title: "1984", author: "George Orwell", rating: 4 },
  {
    title: "How to Win Friends and Influence People",
    author: "Dale Carnegie",
    rating: 4,
  },
  { title: "Never Split the Difference", author: "Chris Voss", rating: 4.5 },
  { title: "Dopamine Nation", author: "Anna Lembke", rating: 4 },
  {
    title: "The Gene: An Intimate History",
    author: "Siddhartha Mukherjee",
    rating: 5,
  },
  {
    title: "Man's Search for Meaning",
    author: "Viktor E. Frankl",
    rating: 4.5,
  },
  {
    title: "Sapiens: A Brief History of Humankind",
    author: "Yuval Noah Harari",
    rating: 4.5,
  },
  {
    title: "The 7 Habits of Highly Effective People",
    author: "Stephen R. Covey",
    rating: 4.5,
  },
  { title: "And Then There Were None", author: "Agatha Christie", rating: 5 },
  {
    title: "The Murder of Roger Ackroyd",
    author: "Agatha Christie",
    rating: 4.5,
  },
  { title: "Five Little Pigs", author: "Agatha Christie", rating: 4 },
];

function BookSection({ id, label, books, showRating = false, className = "" }) {
  return (
    <>
      <h2 id={id} className={`${styles.heading} mb-3`}>
        {label}
      </h2>
      <ul aria-labelledby={id} className={`${styles.units} ${className}`}>
        {books.map((book) => (
          <Card
            as="li"
            key={book.title}
            className="flex flex-col justify-between gap-4"
          >
            <div className="min-w-0">
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(book.title + " " + book.author)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink hover:text-ink hover:underline underline-offset-2 transition-colors block -my-2 py-2"
              >
                {book.title}
              </a>
              <p className="text-muted text-[15px]">{book.author}</p>
            </div>
            {showRating && <StarRating rating={book.rating} />}
          </Card>
        ))}
      </ul>
    </>
  );
}

export default function BooksPage() {
  return (
    <>
      <Head>
        <title>Books | Ananth Preetham</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Books Ananth Preetham has read, with ratings."
        />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <PageShell
        title="Books"
        aside={
          <>
            <p>What I&apos;ve been reading.</p>
            <Quote color="sky" by="What I kept from Viktor Frankl">
              Your last human freedom is to choose your attitude in any given
              set of circumstances.
            </Quote>
          </>
        }
      >
        <BookSection
          id="currently-reading"
          label="Currently reading"
          books={currentlyReading}
          className="mb-8"
        />
        <BookSection
          id="on-the-shelf"
          label="On the shelf, yet to read"
          books={onTheShelf}
          className="mb-8"
        />
        <BookSection id="read" label="Read" books={books} showRating />
      </PageShell>
    </>
  );
}
