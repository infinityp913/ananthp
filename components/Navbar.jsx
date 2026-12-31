import Link from 'next/link';
import { useRouter } from 'next/router';

const navItems = {
  '/': {
    name: 'home',
  },
  '/notes': {
    name: 'notes',
  },
  '/projects': {
    name: 'projects',
  },
  '/work': {
    name: 'work',
  },
  '/books': {
    name: 'books',
  },
};

export function Navbar() {
  const router = useRouter();

  return (
    <nav
      id="nav"
      aria-label="Site"
      className="-ml-[5px] flex flex-wrap text-[15px] tracking-tight"
    >
      {Object.entries(navItems).map(([path, { name }]) => {
        const isActive =
          path === '/'
            ? router.pathname === '/'
            : router.pathname === path ||
              router.pathname.startsWith(`${path}/`);
        return (
          <Link
            key={path}
            href={path}
            aria-current={isActive ? 'page' : undefined}
            className={`transition-all hover:text-ink flex align-middle relative py-3 px-[5px] ${isActive ? 'text-ink' : 'text-muted'}`}
          >
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
