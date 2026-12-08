import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import PlayStoreButton from '@/components/PlayStoreButton';

const features = [
  { title: 'Smart diary & scheduling', desc: 'Plan lessons, manage availability, and handle recurring sessions with a clear diary view.', icon: CalendarIcon },
  { title: 'Pupil management', desc: 'Keep pupil profiles, contact details, lesson history, and notes organised in one place.', icon: UsersIcon },
  { title: 'Progress tracking', desc: 'Record lesson outcomes and track pupil progress from first lesson to test day.', icon: ChartIcon },
  { title: 'Payments & packages', desc: 'Track lesson payments, packages, and balances without messy spreadsheets.', icon: MoneyIcon },
  { title: 'Reminders & communication', desc: 'Stay on top of lessons and keep pupils informed with built-in workflows.', icon: BellIcon },
  { title: 'Works offline', desc: 'Use key diary actions even when signal drops — changes sync when you’re back online.', icon: SyncIcon },
];

export default function InstructorPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] overflow-x-hidden">
      <SiteHeader />

      <section className="relative hero-mesh border-b border-[var(--border)]">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-16 -left-10 w-48 md:w-80 h-48 md:h-80 rounded-full bg-[var(--sunset)]/14 blur-3xl animate-blob" />
          <div className="absolute top-20 right-[5%] w-48 md:w-72 h-48 md:h-72 rounded-full bg-[#4A74A5]/10 blur-3xl animate-blob-slow" />
        </div>
        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20 md:pt-24 md:pb-24">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <div className="animate-fade-in-up">
              <div className="section-eyebrow mb-5 sm:mb-6"><span className="w-1.5 h-1.5 rounded-full bg-[var(--sunset)]" /> For driving instructors</div>
              <h1 className="text-[2.1rem] sm:text-5xl md:text-6xl font-black tracking-tight text-[var(--text-primary)] leading-[1.1] mb-5 sm:mb-6">
                Less admin.
                <br /><span className="text-gradient-sunset">More teaching.</span>
              </h1>
              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl mb-7 sm:mb-9">
                Lesson Tracker Pro gives driving instructors a modern workspace for diary, pupils, progress, and payments — so your business runs smoothly every day.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-center">
                <PlayStoreButton className="justify-center sm:justify-start" />
                <Link href="/contact" className="btn-secondary px-7 py-3.5 text-base w-full sm:w-auto">Talk to us</Link>
              </div>
              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-x-5 sm:gap-y-2 text-sm text-[var(--text-muted)]">
                <span className="flex items-center gap-2"><Dot /> Diary & lessons</span>
                <span className="flex items-center gap-2"><Dot /> Pupils & progress</span>
                <span className="flex items-center gap-2"><Dot /> Payments & records</span>
              </div>
            </div>

            <div className="animate-fade-in-up animate-delay-200">
              <div className="glass rounded-[28px] p-7 md:p-8">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">Instructor workspace</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">Designed for day-to-day driving instruction</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-[var(--sunset-light)] text-[var(--sunset)] flex items-center justify-center">
                    <CalendarIcon className="w-5 h-5" />
                  </div>
                </div>
                <div className="space-y-3">
                  {[
                    { color: '#f3751f', t: 'Manage your diary', s: 'Lessons, gaps, and recurring sessions' },
                    { color: '#4A74A5', t: 'Track pupil progress', s: 'Skills, notes, and lesson history' },
                    { color: '#10b981', t: 'Handle payments cleanly', s: 'Packages, balances, and records' },
                  ].map((r) => (
                    <div key={r.t} className="flex items-center gap-3 p-4 rounded-2xl bg-white/70 border border-white/80">
                      <div className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center" style={{ background: `${r.color}14` }}>
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: r.color }} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)]">{r.t}</p>
                        <p className="text-xs text-[var(--text-muted)]">{r.s}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-[var(--surface)] border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6">
          <div className="text-center mb-10 sm:mb-14">
            <div className="section-eyebrow mb-4">Features</div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--text-primary)] tracking-tight">Everything you need to run lessons professionally</h2>
            <p className="text-[var(--text-secondary)] mt-3 max-w-2xl mx-auto text-sm sm:text-base">Practical tools built around how driving instructors actually work.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="glass rounded-3xl p-7 transition-transform duration-300 hover:-translate-y-1">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--sunset-light)] text-[var(--sunset)] flex items-center justify-center mb-5">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">{f.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-[var(--surface-2)]">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--text-primary)] tracking-tight mb-4">Built for the road, not the desk</h2>
          <p className="text-[var(--text-secondary)] leading-relaxed mb-8 max-w-2xl mx-auto text-sm sm:text-base">
            From lesson planning to pupil progress and payments, Lesson Tracker Pro keeps your day moving — including when you’re offline.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4">
            <PlayStoreButton className="justify-center" />
            <Link href="/contact" className="btn-secondary px-8 py-3.5 w-full sm:w-auto">Contact us</Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Dot() {
  return <span className="w-5 h-5 rounded-full bg-green-50 text-green-600 inline-flex items-center justify-center border border-green-100"><svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg></span>;
}
function CalendarIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>;
}
function ChartIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>;
}
function MoneyIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
}
function SyncIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182M21.015 4.356v4.992" /></svg>;
}
function UsersIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>;
}
function BellIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>;
}
