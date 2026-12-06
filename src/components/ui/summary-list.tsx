type SummaryListProps = {
  items: { label: string; value: string }[];
};

export function SummaryList({ items }: SummaryListProps) {
  return (
    <dl className="flex w-full flex-col gap-3.5">
      {items.map((item) => (
        <div key={item.label} className="flex w-full items-center text-small-regular">
          <dt className="min-w-0 flex-1 text-text-muted">{item.label}</dt>
          <dd className="whitespace-nowrap text-small-medium text-text-primary">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
