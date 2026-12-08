import Image from 'next/image';

export default function AppLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: { box: 'w-9 h-9', px: 22, text: 'text-sm', sub: 'text-[10px]' },
    md: { box: 'w-11 h-11', px: 30, text: 'text-lg', sub: 'text-xs' },
    lg: { box: 'w-16 h-16', px: 44, text: 'text-2xl', sub: 'text-sm' },
  };
  const s = sizes[size];

  return (
    <div className="flex items-center gap-3">
      <div className={`${s.box} relative rounded-2xl overflow-hidden bg-white shadow-md ring-1 ring-black/5 flex items-center justify-center`}>
        <Image src="/logo.png" alt="Lesson Tracker Pro logo" width={s.px} height={s.px} className="object-contain" priority />
      </div>
      <div className="leading-tight">
        <p className={`${s.text} font-bold text-[var(--text-primary)] tracking-tight`}>
          Lesson Tracker <span className="text-[var(--sunset)]">Pro</span>
        </p>
        {size !== 'sm' && <p className={`${s.sub} text-[var(--text-muted)] mt-0.5`}>Driving school management</p>}
      </div>
    </div>
  );
}
