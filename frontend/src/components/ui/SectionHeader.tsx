interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  level?: "h1" | "h2";
}

export default function SectionHeader({ title, subtitle, action, level = "h2" }: SectionHeaderProps) {
  const Tag = level;
  return (
    <div className={`flex items-end justify-between gap-4 w-full${level === "h1" ? " mb-6" : ""}`}>
      <div>
        <Tag className={`font-display font-extrabold text-32 tracking-tight${level === "h1" ? " text-cream" : ""}`}>
          {title}
        </Tag>
        {subtitle && (
          <p className="text-sm text-white/60 mt-1">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
