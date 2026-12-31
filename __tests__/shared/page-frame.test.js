import { render, screen, within } from '@testing-library/react';
import Home from '@/pages/index';
import WorkPage from '@/pages/work/index';
import ProjectsPage from '@/pages/projects/index';
import BooksPage from '@/pages/books/index';
import NotesPage from '@/pages/notes/index';
import NotePage from '@/pages/notes/[slug]';

jest.mock('next/router', () => ({
  useRouter: jest.fn(() => ({ pathname: '/', push: jest.fn() })),
}));

const note = { slug: 'a', title: 'A note', html: '<p>Hi</p>', tags: [], backlinks: [], readingTime: 1 };

const innerPages = [
  ['work', <WorkPage key="w" />],
  ['projects', <ProjectsPage key="p" />],
  ['books', <BooksPage key="b" />],
  ['notes', <NotesPage key="n" />],
  ['note', <NotePage key="s" note={note} />],
];

describe('Shared page frame', () => {
  it.each([['home', <Home key="h" />], ...innerPages])('%s has one main, one h1 and the same nav', (_, page) => {
    render(page);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const nav = screen.getByRole('navigation', { name: 'Site' });
    expect(within(nav).getAllByRole('link').map((a) => a.textContent)).toEqual([
      'home', 'notes', 'projects', 'work', 'books',
    ]);
  });

  it.each([['home', <Home key="h" />], ...innerPages.slice(0, 4)])('%s has one credited quote in the rail', (_, page) => {
    render(page);
    const quotes = within(screen.getByRole('banner')).getAllByRole('figure');
    expect(quotes).toHaveLength(1);
    expect(quotes[0].querySelector('figcaption').textContent).not.toBe('');
  });

  it.each([['home', <Home key="h" />], ...innerPages])('%s links my photo back home', (_, page) => {
    render(page);
    const link = screen.getByRole('link', { name: 'Ananth Preetham' });
    expect(link).toHaveAttribute('href', '/');
    expect(link.querySelector('img').getAttribute('src')).toContain('ananth.webp');
  });
});
