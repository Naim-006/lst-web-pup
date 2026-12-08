type Props = {
  href?: string;
  className?: string;
  compact?: boolean;
};

const PLAY_URL =
  'https://play.google.com/store/apps/details?id=com.lessontrackerpro.lesson_tracker_pro&pcampaignid=web_share';

export default function PlayStoreButton({ href = PLAY_URL, className = '', compact = false }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-3 rounded-2xl bg-[#111827] text-white px-5 py-3 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 ${className}`}
      aria-label="Get it on Google Play"
    >
      <svg viewBox="0 0 24 24" className={compact ? 'w-6 h-6' : 'w-7 h-7'} aria-hidden="true">
        <path fill="#34A853" d="M1.5 3.6c-.1.2-.2.5-.2.8v15.2c0 .3.1.6.2.8l8.7-8.4L1.5 3.6z" />
        <path fill="#FBBC04" d="M14.7 7.5 3.2 1.1c-.3-.2-.7-.2-1 0l8.8 8.5 3.7-2.1z" />
        <path fill="#EA4335" d="M3.2 22.9l11.5-6.4-3.7-2.1L2.2 22.9c.3.2.7.2 1 0z" />
        <path fill="#4285F4" d="m20.8 10.2-3.8-2.1L13 12l4 3.9 3.8-2.1c.7-.4.7-1.2 0-1.6z" />
      </svg>
      <div className="leading-none text-left">
        <p className={`uppercase tracking-[0.12em] text-white/70 ${compact ? 'text-[9px]' : 'text-[10px]'}`}>Get it on</p>
        <p className={`font-semibold tracking-tight mt-1 ${compact ? 'text-[16px]' : 'text-[18px]'}`}>Google Play</p>
      </div>
    </a>
  );
}
