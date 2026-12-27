export default function RoyalDivider({ light = false, className = '' }) {
  const lineClass = light ? 'bg-royal-gold-light/40' : 'bg-royal-gold/50';
  const diamondClass = light ? 'border-royal-gold-light bg-royal-gold-light/30' : 'border-royal-gold bg-royal-gold/25';

  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className={`h-px w-12 sm:w-20 ${lineClass}`} />
      <span className={`h-2.5 w-2.5 rotate-45 border ${diamondClass}`} />
      <span className={`h-px w-12 sm:w-20 ${lineClass}`} />
    </div>
  );
}
