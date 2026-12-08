import Link from 'next/link';
import AppLogo from './AppLogo';

const nav = [
  { href: '/instructor', label: 'For Instructors' },
  { href: '/pupil', label: 'For Pupils' },
  { href: '/help', label: 'Help' },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/75 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
        <Link href="/" className="shrink-0 min-w-0">
          <AppLogo size="sm" />
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-[var(--sunset)] transition-colors">
              {item.label}
            </Link>
          ))}
          <Link href="/contact" className="btn-primary px-5 py-2.5 text-sm">Contact</Link>
        </nav>
        <div className="md:hidden flex items-center gap-2 text-sm font-medium">
          <Link href="/instructor" className="px-2 py-2 text-[var(--text-secondary)] hover:text-[var(--sunset)]">Instructors</Link>
          <Link href="/pupil" className="px-2 py-2 text-[var(--text-secondary)] hover:text-[var(--sunset)]">Pupils</Link>
        </div>
      </div>
    </header>
  );
}
