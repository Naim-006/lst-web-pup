import Link from 'next/link';
import AppLogo from './AppLogo';

export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-white/70 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="flex flex-col gap-3">
          <AppLogo size="sm" />
          <p className="text-sm text-[var(--text-muted)] max-w-xs">
            The all-in-one platform for driving instructors, pupils, and driving schools.
          </p>
          <p className="text-xs text-[var(--text-muted)]">&copy; {new Date().getFullYear()} Lesson Tracker Pro. All rights reserved.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
          <div>
            <p className="font-semibold text-[var(--text-primary)] mb-3">Platform</p>
            <div className="flex flex-col gap-2 text-[var(--text-secondary)]">
              <Link href="/" className="hover:text-[var(--sunset)] transition-colors">Home</Link>
              <Link href="/instructor" className="hover:text-[var(--sunset)] transition-colors">For Instructors</Link>
              <Link href="/pupil" className="hover:text-[var(--sunset)] transition-colors">For Pupils</Link>
            </div>
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)] mb-3">Support</p>
            <div className="flex flex-col gap-2 text-[var(--text-secondary)]">
              <Link href="/help" className="hover:text-[var(--sunset)] transition-colors">Help Centre</Link>
              <Link href="/contact" className="hover:text-[var(--sunset)] transition-colors">Contact</Link>
              <Link href="/forgot-password" className="hover:text-[var(--sunset)] transition-colors">Reset password</Link>
            </div>
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)] mb-3">Account</p>
            <div className="flex flex-col gap-2 text-[var(--text-secondary)]">
              <Link href="/signout" className="hover:text-[var(--sunset)] transition-colors">Sign out</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
