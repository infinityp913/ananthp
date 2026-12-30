import { render, screen, fireEvent } from '@testing-library/react';
import Home from '@/pages/index';

jest.mock('next/router', () => ({
  useRouter: jest.fn(() => ({ pathname: '/', push: jest.fn() })),
}));

describe('Home page — layout alignment', () => {
  it('section does not use the old h-screen layout', () => {
    const { container } = render(<Home />);
    const section = container.querySelector('section');
    expect(section.className).not.toContain('h-screen');
  });

  it('section uses max-w-2xl to align with Work and Projects pages', () => {
    const { container } = render(<Home />);
    const section = container.querySelector('section');
    expect(section.className).toContain('max-w-2xl');
  });
});

describe('Home page — social icon touch targets', () => {
  it('LinkedIn icon wrapper has min-h-[44px]', () => {
    render(<Home />);
    const linkedinLink = screen.getByTitle('LinkedIn');
    expect(linkedinLink.className).toContain('min-h-[44px]');
  });

  it('LinkedIn icon wrapper has min-w-[44px]', () => {
    render(<Home />);
    const linkedinLink = screen.getByTitle('LinkedIn');
    expect(linkedinLink.className).toContain('min-w-[44px]');
  });

  it('GitHub icon wrapper has min-h-[44px]', () => {
    render(<Home />);
    const githubLink = screen.getByTitle('GitHub');
    expect(githubLink.className).toContain('min-h-[44px]');
  });

  it('GitHub icon wrapper has min-w-[44px]', () => {
    render(<Home />);
    const githubLink = screen.getByTitle('GitHub');
    expect(githubLink.className).toContain('min-w-[44px]');
  });

  it('X icon links to the X profile in a new tab with a 44px target', () => {
    render(<Home />);
    const xLink = screen.getByTitle('X');
    expect(xLink).toHaveAttribute('href', 'https://x.com/ananthp_');
    expect(xLink).toHaveAttribute('target', '_blank');
    expect(xLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(xLink).toHaveAttribute('aria-label', 'X');
    expect(xLink.className).toContain('min-h-[44px]');
    expect(xLink.className).toContain('min-w-[44px]');
  });
});

describe('Home page — footer spacing', () => {
  it('footer has py-12 (not py-24)', () => {
    const { container } = render(<Home />);
    const footer = container.querySelector('footer');
    expect(footer.className).toContain('py-12');
    expect(footer.className).not.toContain('py-24');
  });
});

describe('Home page — br cleanup', () => {
  it('homepage has no bare <br> elements', () => {
    const { container } = render(<Home />);
    const brElements = container.querySelectorAll('br');
    expect(brElements).toHaveLength(0);
  });
});

describe('Home page — memoji present', () => {
  it('memoji image renders on home page', () => {
    render(<Home />);
    const memoji = screen.getByAltText('Ananth Preetham');
    expect(memoji).toBeInTheDocument();
  });
});

describe('Home page — active nav state', () => {
  it('home nav link has text-neutral-200 when pathname is /', () => {
    render(<Home />);
    const homeLink = screen.getByRole('link', { name: /^home$/i });
    expect(homeLink.className).toContain('text-neutral-200');
  });

  it('projects nav link does not have text-neutral-200 when on home page', () => {
    render(<Home />);
    const projectsLink = screen.getByRole('link', { name: /^projects$/i });
    expect(projectsLink.className).not.toContain('text-neutral-200');
  });

  it('work nav link does not have text-neutral-200 when on home page', () => {
    render(<Home />);
    const workLink = screen.getByRole('link', { name: /^work$/i });
    expect(workLink.className).not.toContain('text-neutral-200');
  });
});

describe('Home page — latest notes', () => {
  const latestNotes = [
    { slug: 'beta', title: 'Beta note', date: '2026-03-01', tags: [], description: 'About ML.', readingTime: 2 },
  ];

  it('renders a card for each latest note', () => {
    render(<Home latestNotes={latestNotes} />);
    expect(screen.getByRole('link', { name: /beta note/i })).toHaveAttribute('href', '/notes/beta');
  });

  it('links to all notes', () => {
    render(<Home latestNotes={latestNotes} />);
    expect(screen.getByRole('link', { name: /all notes/i })).toHaveAttribute('href', '/notes');
  });

  it('shows latest notes near the top, before the bio', () => {
    render(<Home latestNotes={latestNotes} />);
    const notesHeading = screen.getByText(/latest notes/i);
    const bio = screen.getByText(/Currently building/);
    expect(
      notesHeading.compareDocumentPosition(bio) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('hides the section when there are no notes', () => {
    render(<Home />);
    expect(screen.queryByText(/latest notes/i)).not.toBeInTheDocument();
  });
});

describe('Home page — perseverance video', () => {
  it('embeds the updated YouTube video', () => {
    render(<Home />);
    fireEvent.click(screen.getByRole('button', { name: /persevering when things get hard/i }));
    expect(screen.getByTitle('Persevering when things get hard')).toHaveAttribute(
      'src',
      'https://www.youtube.com/embed/A_u9Hc0Yg1o',
    );
  });
});

describe('Home page — bio project links', () => {
  it.each([
    ['Matherium', 'https://matherium.org'],
    ['TARP Field', 'https://github.com/infinityp913/tarp-field'],
    ['TARP Lab', 'https://github.com/infinityp913/tarp-lab'],
  ])('links %s to %s in a new tab', (name, href) => {
    render(<Home />);
    const link = screen.getByRole('link', { name });
    expect(link).toHaveAttribute('href', href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('Home page — bio Nike bullets', () => {
  it('places the internship and current role in chronological order', () => {
    render(<Home />);
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    const order = [/VR headset/, /Nike.*intern/, /IDFs/, /Matherium/, /^(?!.*intern).*Nike/, /TARP Field/].map(
      (pattern) => items.findIndex((text) => pattern.test(text)),
    );
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});

describe('Home page — heading', () => {
  it('h1 reads "Hi, I\'m Ananth."', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      "Hi, I'm Ananth."
    );
  });
});
