import FilterButton from "@/components/ui/FilterButton";

/** One row of filter buttons on a category or brand page: "Gender: Men (4) Women (7)". */
export default function FilterRow({
  label,
  options,
  active,
  hrefFor,
}: {
  label: string;
  options: { value: string; label: string; count: number }[];
  /** The value that is on now, if any. */
  active: string | undefined;
  /** The address of the button for one value. */
  hrefFor: (value: string) => string;
}) {
  if (options.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium uppercase text-ink/80">{label}</span>
      {options.map(({ value, label: optionLabel, count }) => (
        <FilterButton
          key={value}
          href={hrefFor(value)}
          active={active === value}
        >
          {optionLabel} ({count})
        </FilterButton>
      ))}
    </div>
  );
}
