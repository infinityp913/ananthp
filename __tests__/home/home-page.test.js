import { render, screen, within } from '@testing-library/react';
import fs from 'fs';
import { currentlyReading } from '@/lib/books';
import path from 'path';
import Home from '@/pages/index';
import ProjectsPage from '@/pages/projects/index';
import { getAllNotes } from '@/lib/notes';

jest.mock('next/router', () => ({
  useRouter: jest.fn(() => ({ pathname: '/', push: jest.fn() })),
}));

const row = (name) => screen.getByRole('heading', { level: 3, name, hidden: true }).closest('details');

describe('Home page: who I am', () => {
  it('has exactly one h1 with my name, and says what I do', () => {
    render(<Home />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ananth Preetham');
    expect(screen.getByText(/I build voice AI, AI agents/)).toBeInTheDocument();
  });

  it('marks only home as active in the nav', () => {
    render(<Home />);
    expect(screen.getByRole('link', { name: /^home$/i })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /^projects$/i })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: /^work$/i })).not.toHaveAttribute('aria-current');
  });

  it.each([
    ['GitHub', 'https://github.com/infinityp913'],
    ['X', 'https://x.com/ananthp_'],
    ['LinkedIn', 'https://linkedin.com/in/ananth-preetham'],
  ])('links to %s in a new tab with a 44px target', (name, href) => {
    render(<Home />);
    const link = screen.getAllByRole('link', { name }).find((a) => a.getAttribute('href') === href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.className).toContain('min-h-[44px]');
    expect(link.className).toContain('min-w-[44px]');
  });

  it('has no bare <br> elements', () => {
    const { container } = render(<Home />);
    expect(container.querySelectorAll('br')).toHaveLength(0);
  });
});

describe('Home page: work by category', () => {
  it.each([
    ['Agentic AI', 'agentic', ['GraphRAG agent, Nike', 'Pomelo', 'Agentic GIS']],
    ['Voice AI', 'voice', ['Matherium', 'WebRTC server in Go']],
    ['Production ML', 'production', ['Computer vision ML pipeline in production, Nike']],
    ['Hardware', 'hardware', ['GPU training server', 'VR headset for learning']],
    ['Model training & research', 'models', ['Trained custom text-to-speech for voice agents', 'Product naming, Nike', 'Persona avatars, Qwen 3.5 (2B)', 'ESM2 on ProteinGym', 'I-JEPA from scratch']],
    ['Full-stack apps', 'fullstack', ['Tharros lab software', 'Pompeii art map', 'HabitTracker']],
  ])('%s lists its work and links to the same group on Projects', (name, id, items) => {
    render(<Home />);
    const block = screen.getByRole('region', { name });
    expect(within(block).getByRole('link', { name })).toHaveAttribute('href', `/projects#${id}`);
    items.forEach((item) => expect(block).toContainElement(row(item)));
  });

  it('leads with voice AI, then agentic AI', () => {
    const { container } = render(<Home />);
    expect([...container.querySelectorAll('h2 a[href^="/projects#"]')].slice(0, 2).map((a) => a.textContent)).toEqual(['Voice AI', 'Agentic AI']);
  });

  it('shows my latest notes and the Persevering card beside the work, not below it', () => {
    render(<Home latestNotes={[{ slug: 'beta', title: 'Beta note', date: '2026-03-01' }]} />);
    const agentic = screen.getByRole('region', { name: 'Agentic AI' });
    expect(agentic.nextElementSibling).toBe(screen.getByRole('region', { name: 'Latest notes' }));
    expect(screen.getByRole('region', { name: 'Voice AI' }).nextElementSibling).toBe(screen.getByRole('region', { name: 'Persevering' }));
  });

  it('has no footer credits', () => {
    const { container } = render(<Home />);
    expect(container).not.toHaveTextContent(/inspired by/i);
  });

  it('says what each item is before it is opened', () => {
    const { container } = render(<Home />);
    container.querySelectorAll('details').forEach((d) => {
      expect(d.open).toBe(false);
      expect(d.querySelector('summary h3 + span').textContent.length).toBeGreaterThan(15);
    });
  });

  it('gives every opened row a link to its own entry on Projects', () => {
    const projects = render(<ProjectsPage />);
    const ids = [...projects.container.querySelectorAll('.project-card')].map((card) => card.id);
    expect(new Set(ids).size).toBe(ids.length);
    projects.unmount();

    const { container } = render(<Home />);
    container.querySelectorAll('details').forEach((d) => {
      const link = d.querySelector('a[href^="/projects#"]');
      expect(ids).toContain(link?.getAttribute('href').split('#')[1]);
    });
  });

  it('describes the end-to-end Matherium voice system and links the Go repo', () => {
    render(<Home />);
    const text = row('Matherium').textContent;
    [/end to end/i, /speech-to-text/i, /text-to-speech/i, /LLM/, /WebRTC in Go/, /early sign of PMF/].forEach((p) =>
      expect(text).toMatch(p),
    );
    const repo = within(row('WebRTC server in Go')).getByRole('link', { name: 'GitHub', hidden: true });
    expect(repo).toHaveAttribute('href', 'https://github.com/infinityp913/voice-agent-webrtc-router');
    expect(repo).toHaveAttribute('target', '_blank');
    expect(repo).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows I co-founded Matherium before opening it, and links the build notes', () => {
    render(<Home />);
    const matherium = row('Matherium');
    expect(matherium.querySelector('summary')).toHaveTextContent(/co-founder/i);
    expect(matherium.querySelectorAll('a[href^="/notes/"]')).toHaveLength(4);
  });

  it('says Ria Voice ran on Mistral-7B, not GPT', () => {
    render(<Home />);
    expect(row('Ria Voice')).toHaveTextContent(/Mistral-7B/);
    expect(row('Ria Voice')).not.toHaveTextContent(/GPT/);
  });

  it('does not claim I dug at Tharros', () => {
    render(<Home />);
    expect(row('Tharros lab software')).toHaveTextContent(/working in the lab/);
    expect(row('Tharros lab software')).not.toHaveTextContent(/digging/);
  });

  it('points every note link at a published note, and every image at a real file', () => {
    const { container } = render(<Home />);
    const slugs = getAllNotes().map((n) => `/notes/${n.slug}`);
    const noteLinks = [...container.querySelectorAll('details a[href^="/notes/"]')];
    expect(noteLinks.length).toBeGreaterThanOrEqual(3);
    noteLinks.forEach((a) => expect(slugs).toContain(a.getAttribute('href')));
    container.querySelectorAll('details img').forEach((img) => {
      const src = new URL(img.src, 'http://localhost').searchParams.get('url');
      expect(fs.existsSync(path.join(process.cwd(), 'public', src))).toBe(true);
    });
  });

  it('lists where I have worked and links to the full history', () => {
    render(<Home />);
    const block = screen.getByRole('region', { name: /where i've worked/i });
    expect(within(block).getByRole('link')).toHaveAttribute('href', '/work');
    expect(within(block).getAllByText('Nike')).toHaveLength(2);
  });
});

describe('Home page: notes', () => {
  const latestNotes = [
    { slug: 'beta', title: 'Beta note', date: '2026-03-01', tags: [], description: 'About ML.', readingTime: 2 },
  ];

  it('lists the latest notes and links to all of them', () => {
    render(<Home latestNotes={latestNotes} />);
    expect(screen.getByRole('link', { name: /beta note/i })).toHaveAttribute('href', '/notes/beta');
    expect(screen.getByRole('link', { name: /latest notes/i })).toHaveAttribute('href', '/notes');
  });

  it('hides the notes block when there are no notes', () => {
    render(<Home />);
    expect(screen.queryByText(/latest notes/i)).not.toBeInTheDocument();
  });

  it('keeps the notes to myself', () => {
    render(<Home />);
    expect(within(screen.getByRole('region', { name: 'Notes to myself' })).getAllByRole('listitem')).toHaveLength(5);
  });
});

describe('Home page: personality', () => {
  it('does not present Pomelo as current work', () => {
    const { container } = render(<Home />);
    expect(container).not.toHaveTextContent(/to now|building now|Co-founder of Pomelo/i);
  });

  it('opens with a credited quote', () => {
    render(<Home />);
    expect(screen.getByText(/You can't connect the dots looking forward/).closest('figure')).toHaveTextContent('Steve Jobs');
  });

  it.each([
    ['The learning app I co-founded', '/projects#pomelo'],
    ['The computer I built to train on', '/projects#gpu-server'],
    ["What I'm reading", '/books'],
  ])('has a picture tile "%s"', (name, href) => {
    render(<Home />);
    expect(within(screen.getByRole('region', { name })).getByRole('link')).toHaveAttribute('href', href);
  });

  it('links the Persevering line to the video and credits it', () => {
    render(<Home />);
    const card = screen.getByRole('region', { name: 'Persevering' });
    const link = within(card).getByRole('link', { name: /some good in this world, Mr\. Frodo, and it's worth fighting for/ });
    expect(link).toHaveAttribute('href', 'https://www.youtube.com/watch?v=A_u9Hc0Yg1o');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(card).toHaveTextContent('Sam to Frodo, The Lord of the Rings: The Two Towers');
  });

  it('shows every current book on the shelf', () => {
    render(<Home />);
    expect(within(screen.getByRole('region', { name: "What I'm reading" })).getAllByRole('listitem').map((li) => li.textContent)).toEqual(
      currentlyReading.map((b) => b.title),
    );
  });
});
