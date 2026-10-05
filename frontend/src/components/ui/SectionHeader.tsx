interface SectionHeaderProps {
  title: React.ReactNode;
  subtitle?: string;
  action?: React.ReactNode;
  level?: "h1" | "h2";
}

export default function SectionHeader({
  title,
  subtitle,
  action,
  level = "h1",
}: SectionHeaderProps) {
  const Tag = level;
  return (
    <div
      className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full"
    >
      <div>
        <Tag
          className={`font-display font-extrabold text-center md-text-start text-32 tracking-tight text-balance${level === "h1" ? " text-cream" : ""}`}
        >
          {title}
        </Tag>
        {subtitle && <p className="text-lg md-text-sm text-center md-text-start text-white/75 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
