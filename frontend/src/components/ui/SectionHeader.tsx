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
      <div className="text-left">
        <Tag
          className={`font-display font-extrabold text-left text-32 tracking-tight text-balance${level === "h1" ? " text-cream" : ""}`}
        >
          {title}
        </Tag>
        {subtitle && <p className="text-[15px] sm:text-base text-left text-white/60 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
