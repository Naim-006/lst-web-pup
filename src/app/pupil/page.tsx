import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

const pupilSteps = [
  { step: '01', title: 'Get your invite link', desc: 'Your driving instructor sends you a secure invite link.' },
  { step: '02', title: 'Register in minutes', desc: 'Open the link, confirm your details, and create your account.' },
  { step: '03', title: 'Track your journey', desc: 'Stay up to date with lessons, progress, and updates from your instructor.' },
];

const benefits = [
  { title: 'Simple registration', desc: 'No complicated setup — just use the invite link from your instructor.', icon: LinkIcon },
  { title: 'Lesson visibility', desc: 'Know what’s booked and what’s coming next.', icon: CalendarIcon },
  { title: 'Progress you can see', desc: 'Understand your improvement as you move toward test day.', icon: ChartIcon },
  { title: 'Secure & personal', desc: 'Your account is linked to your instructor and your own details.', icon: ShieldIcon },
];

export default function PupilPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] overflow-x-hidden">
      <SiteHeader />

      <section className="relative hero-mesh border-b border-[var(--border)]">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-16 right-[5%] w-48 md:w-72 h-48 md:h-72 rounded-full bg-[#4A74A5]/12 blur-3xl animate-blob" />
          <div className="absolute bottom-0 left-[5%] w-48 md:w-72 h-48 md:h-72 rounded-full bg-[var(--sunset)]/10 blur-3xl animate-blob-slow" />
        </div>
        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20 md:pt-24 md:pb-24">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <div className="animate-fade-in-up">
              <div className="section-eyebrow mb-5 sm:mb-6" style={{ color: '#4A74A5', background: 'rgba(74,116,165,0.1)', borderColor: 'rgba(74,116,165,0.16)' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#4A74A5]" /> For pupils
              </div>
              <h1 className="text-[2.1rem] sm:text-5xl md:text-6xl font-black tracking-tight text-[var(--text-primary)] leading-[1.1] mb-5 sm:mb-6">
                Your driving journey,
                <br /><span className="text-gradient-sunset">clearly tracked.</span>
              </h1>
              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl mb-7 sm:mb-9">
                Lesson Tracker Pro helps pupils stay connected with their instructor, follow lessons, and see real progress — all in one simple experience.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Link href="/help" className="btn-primary px-7 py-3.5 text-base w-full sm:w-auto">How to get started</Link>
                <Link href="/contact" className="btn-secondary px-7 py-3.5 text-base w-full sm:w-auto">Contact support</Link>
              </div>
              <p className="mt-5 sm:mt-6 text-sm text-[var(--text-muted)]">
                Got an invite link from your instructor? Open it to register.
              </p>
            </div>

            <div className="animate-fade-in-up animate-delay-200">
              <div className="glass rounded-[28px] p-7 md:p-8">
                <p className="text-sm font-semibold text-[var(--text-primary)] mb-1">Pupil portal at a glance</p>
                <p className="text-xs text-[var(--text-muted)] mb-6">What you get after joining</p>
                <div className="space-y-4">
                  {benefits.map((b) => {
                    const Icon = b.icon;
                    return (
                      <div key={b.title} className="flex gap-4 items-start">
                        <div className="w-11 h-11 rounded-2xl bg-[#4A74A5]/10 text-[#4A74A5] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">{b.title}</p>
                          <p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-0.5">{b.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-[var(--surface)] border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6">
          <div className="text-center mb-10 sm:mb-14">
            <div className="section-eyebrow mb-4" style={{ color: '#4A74A5', background: 'rgba(74,116,165,0.1)', borderColor: 'rgba(74,116,165,0.16)' }}>How it works</div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--text-primary)] tracking-tight">Getting started is easy</h2>
            <p className="text-[var(--text-secondary)] mt-3 text-sm sm:text-base">Your instructor handles the setup — you just join and learn.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {pupilSteps.map((s) => (
              <div key={s.step} className="glass rounded-3xl p-7">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#60A5FA] to-[#4A74A5] text-white font-black flex items-center justify-center shadow-lg mb-5">{s.step}</div>
                <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">{s.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-[var(--surface-2)]">
        <div className="max-w-4xl mx-auto px-5 sm:px-6">
          <div className="glass rounded-[24px] sm:rounded-[28px] p-6 sm:p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)] tracking-tight mb-2">Need help with your account?</h2>
              <p className="text-[var(--text-secondary)] leading-relaxed text-sm sm:text-base">If you’re having trouble registering, resetting your password, or opening an invite, we can help.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <Link href="/forgot-password" className="btn-secondary px-6 py-3 text-sm w-full sm:w-auto">Reset password</Link>
              <Link href="/contact" className="btn-primary px-6 py-3 text-sm w-full sm:w-auto">Contact support</Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function CalendarIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>;
}
function ChartIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>;
}
function LinkIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.54a4.5 4.5 0 00-1.242-7.244l-4.5-4.5a4.5 4.5 0 00-6.364 6.364L4.25 8.81" /></svg>;
}
function ShieldIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>;
}
