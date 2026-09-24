import { twMerge } from "tailwind-merge";

type CardProps = {
  children: React.ReactNode;
  className?: string;
  padding?: string;
};

export default function Card({
  children,
  className,
  padding = "p-5",
}: CardProps) {
  return (
    <div
      className={twMerge(
        "bg-cream/10 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-cream/15",
        padding,
        className,
      )}
    >
      {children}
    </div>
  );
}
