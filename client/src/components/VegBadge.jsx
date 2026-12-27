export default function VegBadge({ type = 'veg' }) {
  if (type === 'none') return null;

  const isVeg = type === 'veg';
  return (
    <span
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
        isVeg ? 'border-emerald-400' : 'border-red-400'
      }`}
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    >
      <span
        className={`h-2 w-2 rounded-full ${isVeg ? 'bg-emerald-400' : 'bg-red-400'}`}
      />
    </span>
  );
}
