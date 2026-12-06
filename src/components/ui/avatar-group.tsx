import { Avatar } from "./avatar";

type AvatarGroupProps = {
  names: string[];
  max?: number;
};

export function AvatarGroup({ names, max = 5 }: AvatarGroupProps) {
  const visible = names.slice(0, max);
  const rest = names.length - visible.length;

  return (
    <div className="flex items-start">
      {visible.map((name) => (
        <Avatar key={name} name={name} size="md" className="-mr-2 border-2 border-bg-surface" />
      ))}
      {rest > 0 && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-bg-surface bg-bg-canvas text-caption text-text-secondary">
          +{rest}
        </span>
      )}
    </div>
  );
}
