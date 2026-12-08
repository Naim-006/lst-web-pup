import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import PlayStoreButton from '@/components/PlayStoreButton';

const instructorFeatures = [
  { title: 'Smart diary', desc: 'Plan lessons, recurring sessions, and availability in one clear schedule.', icon: CalendarIcon },
  { title: 'Pupil progress', desc: 'Track skills, lesson history, notes, and readiness for test day.', icon: ChartIcon },
  { title: 'Payments & records', desc: 'Keep lesson payments, packages, and finances organised.', icon: MoneyIcon },
  { title: 'Works offline', desc: 'Keep working on the go — your data syncs when you’re back online.', icon: SyncIcon },
];

const pupilFeatures = [
  { title: 'Easy registration', desc: 'Join securely with your instructor’s invite link.', icon: LinkIcon },
  { title: 'Lesson visibility', desc: 'See your lessons and stay on top of what’s next.', icon: CalendarIcon },
  { title: 'Progress tracking', desc: 'Understand how you’re improving after every lesson.', icon: ChartIcon },
  { title: 'Stay connected', desc: 'Get updates and communicate through your instructor’s setup.', icon: ChatIcon },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] overflow-x-hidden">
      <SiteHeader />

      {/* Hero */}
      <section className="relative hero-mesh border-b border-[var(--border)]">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-16 -left-10 w-48 md:w-72 h-48 md:h-72 rounded-full bg-[var(--sunset)]/14 blur-3xl animate-blob" />
          <div className="absolute top-20 right-[5%] w-52 md:w-80 h-52 md:h-80 rounded-full bg-[#4A74A5]/10 blur-3xl animate-blob-slow" />
          <div className="hidden md:block absolute bottom-0 left-1/2 w-64 h-64 rounded-full bg-[var(--sunset)]/10 blur-3xl animate-blob" />
        </div>

        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20 md:pt-24 md:pb-28">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <div className="animate-fade-in-up">
              <div className="section-eyebrow mb-5 sm:mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sunset)]" />
                The driving school platform
              </div>
              <h1 className="text-[2.1rem] sm:text-5xl md:text-6xl font-black tracking-tight text-[var(--text-primary)] leading-[1.1] mb-5 sm:mb-6">
                Manage lessons.
                <br />
                <span className="text-gradient-sunset">Grow with confidence.</span>
              </h1>
              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl mb-7 sm:mb-9">
                Lesson Tracker Pro brings instructors and pupils into one simple system — diary, progress, payments, and communication, all in one place.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Link href="/instructor" className="btn-primary px-7 py-3.5 text-base w-full sm:w-auto">
                  I&apos;m an Instructor
                  <ArrowIcon />
                </Link>
                <Link href="/pupil" className="btn-secondary px-7 py-3.5 text-base w-full sm:w-auto">
                  I&apos;m a Pupil
                </Link>
              </div>
              <div className="mt-5 sm:mt-6">
                <PlayStoreButton compact className="w-full sm:w-auto justify-center sm:justify-start" />
              </div>
              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-2.5 sm:gap-x-5 sm:gap-y-2 text-sm text-[var(--text-muted)]">
                <span className="flex items-center gap-2"><CheckDot /> Built for real driving lessons</span>
                <span className="flex items-center gap-2"><CheckDot /> Mobile app + web access</span>
              </div>
            </div>

            {/* Visual */}
            <div className="relative animate-fade-in-up animate-delay-200">
              <div className="glass rounded-[24px] sm:rounded-[28px] p-5 sm:p-6 md:p-8 shadow-lg">
                <div className="flex items-start sm:items-center justify-between gap-3 mb-5 sm:mb-6">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">Today&apos;s overview</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">Everything in one place</p>
                  </div>
                  <div className="px-3 py-1.5 rounded-full bg-green-50 text-green-700 text-[11px] sm:text-xs font-semibold border border-green-100 whitespace-nowrap">Live & organised</div>
                </div>
                <div className="space-y-3">
                  <MockRow color="#f3751f" title="Driving lesson — 10:00 AM" sub="Pupil progress updated" badge="Scheduled" />
                  <MockRow color="#4A74A5" title="New pupil registration" sub="Invite accepted via link" badge="Pupil" />
                  <MockRow color="#10b981" title="Payment recorded" sub="Lesson package · receipt ready" badge="Paid" />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-5">
                  <MiniStat label="Lessons" value="Plan" />
                  <MiniStat label="Progress" value="Track" />
                  <MiniStat label="Payments" value="Manage" />
                </div>
              </div>

              <div className="hidden md:flex absolute -top-4 -right-4 glass rounded-2xl px-4 py-3 animate-float shadow-md">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[var(--sunset-light)] flex items-center justify-center text-[var(--sunset)]"><CalendarIcon className="w-5 h-5" /></div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">Smart diary</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Never miss a lesson</p>
                  </div>
                </div>
              </div>
              <div className="hidden md:flex absolute -bottom-4 -left-4 glass rounded-2xl px-4 py-3 animate-float-delayed shadow-md">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#4A74A5]"><SyncIcon className="w-5 h-5" /></div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">Offline ready</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Syncs automatically</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
                <div className="glass-soft rounded-2xl px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[var(--sunset-light)] flex items-center justify-center text-[var(--sunset)] shrink-0"><CalendarIcon className="w-5 h-5" /></div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">Smart diary</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Never miss a lesson</p>
                  </div>
                </div>
                <div className="glass-soft rounded-2xl px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#4A74A5] shrink-0"><SyncIcon className="w-5 h-5" /></div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">Offline ready</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Syncs automatically</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two audiences */}
      <section className="py-14 sm:py-20 bg-[var(--surface)] border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6">
          <div className="text-center mb-10 sm:mb-14">
            <div className="section-eyebrow mb-4">Built for everyone in the journey</div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--text-primary)] tracking-tight">One platform, two clear experiences</h2>
            <p className="text-[var(--text-secondary)] mt-3 max-w-2xl mx-auto text-sm sm:text-base">Whether you teach or learn, Lesson Tracker Pro keeps everything simple and professional.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <AudienceCard
              accent="#f3751f"
              badge="For instructors"
              title="Run your driving business smoothly"
              desc="Manage diary, pupils, progress, and payments from one app — with less admin and more teaching."
              href="/instructor"
              cta="Explore instructor features"
              items={instructorFeatures}
            />
            <AudienceCard
              accent="#4A74A5"
              badge="For pupils"
              title="Stay on track to test day"
              desc="Register with your instructor, follow your lessons, and see your progress in a clear, simple way."
              href="/pupil"
              cta="Explore pupil features"
              items={pupilFeatures}
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-14 sm:py-20 bg-[var(--surface-2)] border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6">
          <div className="text-center mb-10 sm:mb-14">
            <div className="section-eyebrow mb-4">How it works</div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--text-primary)] tracking-tight">Simple from day one</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { n: '01', title: 'Instructor sets up', desc: 'Create your account in the app, set your diary, and add your pupils.' },
              { n: '02', title: 'Pupils join securely', desc: 'Pupils register through an invite link or their instructor’s setup — quick and safe.' },
              { n: '03', title: 'Track everything together', desc: 'Lessons, progress, payments, and updates stay organised in one place.' },
            ].map((s) => (
              <div key={s.n} className="glass rounded-3xl p-7">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sunset-500 to-sunset-700 text-white font-black flex items-center justify-center shadow-[var(--shadow-sunset)] mb-5">{s.n}</div>
                <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">{s.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 sm:py-20 hero-mesh">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--text-primary)] tracking-tight mb-4">Ready to make driving lessons easier?</h2>
          <p className="text-[var(--text-secondary)] mb-8 leading-relaxed">Lesson Tracker Pro is built to keep instructors organised and pupils confident — from the first lesson to test day.</p>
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

function AudienceCard({ accent, badge, title, desc, href, cta, items }: { accent: string; badge: string; title: string; desc: string; href: string; cta: string; items: { title: string; desc: string; icon: any }[] }) {
  return (
    <div className="glass rounded-[24px] sm:rounded-[28px] p-5 sm:p-7 md:p-8 flex flex-col">
      <div className="inline-flex self-start items-center px-3 py-1.5 rounded-full text-xs font-bold mb-4 sm:mb-5" style={{ color: accent, background: `${accent}14`, border: `1px solid ${accent}22` }}>{badge}</div>
      <h3 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight mb-2">{title}</h3>
      <p className="text-sm sm:text-base text-[var(--text-secondary)] mb-5 sm:mb-6 leading-relaxed">{desc}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 sm:mb-7">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <div key={it.title} className="flex gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${accent}12`, color: accent }}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{it.title}</p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed mt-0.5">{it.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-auto">
        <Link href={href} className="inline-flex items-center gap-2 font-semibold text-sm hover:gap-3 transition-all" style={{ color: accent }}>
          {cta} <ArrowIcon />
        </Link>
      </div>
    </div>
  );
}

function MockRow({ color, title, sub, badge }: { color: string; title: string; sub: string; badge: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/70 border border-white/80">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}14`, color }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{title}</p>
        <p className="text-xs text-[var(--text-muted)] truncate">{sub}</p>
      </div>
      <span className="hidden sm:inline-flex text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] border border-[var(--border)]">{badge}</span>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/60 border border-white/80 p-3 text-center">
      <p className="text-sm font-bold text-[var(--text-primary)]">{value}</p>
      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{label}</p>
    </div>
  );
}

function CheckDot() {
  return <span className="w-5 h-5 rounded-full bg-green-50 text-green-600 inline-flex items-center justify-center border border-green-100"><svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg></span>;
}

function ArrowIcon() {
  return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>;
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
function LinkIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.54a4.5 4.5 0 00-1.242-7.244l-4.5-4.5a4.5 4.5 0 00-6.364 6.364L4.25 8.81" /></svg>;
}
function ChatIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" /></svg>;
}
