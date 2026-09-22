import { Check, Flame, Package } from "lucide-react";
import Pill from "../ui/Pill";

type EstadoItem = {
  label: string;
  time: string;
  desc: string;
  variant: "done" | "active" | "muted";
};

function IconDone() {
  return <Check className="w-5 h-5" />;
}
function IconFlame() {
  return <Flame className="w-5 h-5" />;
}
function IconPackage() {
  return <Package className="w-5 h-5" />;
}

type Props = {
  statusHistories?: { status: string; dateTime: string }[];
  currentStatus?: string;
  branchAddress?: string | null;
};

export default function OrderStatusTimeline({
  statusHistories,
  currentStatus,
  branchAddress,
}: Props) {
  if (!statusHistories || statusHistories.length === 0) {
    return (
      <div className="mt-6 rounded-20 bg-cream/10 border-1.5 border-cream/15 p-5 text-center">
        <p className="text-sm text-white/60">Cargando estados...</p>
      </div>
    );
  }

  const timeline: EstadoItem[] = statusHistories
    .slice()
    .sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
    )
    .map((h) => {
      const isActive = h.status === currentStatus;
      return {
        label: h.status,
        time: new Date(h.dateTime).toLocaleTimeString("es-AR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        desc: isActive ? "Estado actual" : "Completado",
        variant: isActive ? ("active" as const) : ("done" as const),
      };
    });

  return (
    <div className="mt-6 relative isolate">
      <div className="absolute left-4.5 top-3 bottom-8 w-0.5 bg-zinc-200 -z-10"></div>
      <div className="grid gap-5 relative z-10">
        {timeline.map((e) => (
          <div
            key={e.label}
            className={`flex gap-4 ${e.variant === "muted" ? "opacity-40" : ""}`}
          >
            <div
              className={`w-9 h-9 rounded-full grid place-items-center shrink-0 ${
                e.variant === "done"
                  ? "bg-emerald-500 text-white"
                  : e.variant === "active"
                    ? "bg-brand text-white"
                    : "bg-zinc-100 text-ink border"
              }`}
            >
              {e.variant === "done" ? (
                <IconDone />
              ) : e.variant === "active" ? (
                <IconFlame />
              ) : (
                <IconPackage />
              )}
            </div>
            <div
              className={`flex-1 rounded-2xl p-4 border-1.5 backdrop-blur-xl ${
                e.variant === "muted"
                  ? "bg-white/5 text-white/60 border-dashed border-white/10"
                  : "bg-cream/10 text-cream border-cream/15"
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="font-display font-bold">{e.label}</span>
                <Pill>{e.time}</Pill>
              </div>
              <p
                className={`text-sm ${e.variant === "done" ? "text-white/80" : e.variant === "muted" ? "text-white/70" : "text-white"}`}
              >
                {e.desc}
              </p>
              {e.variant === "active" && (
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="bg-white text-ink rounded-full px-2.5 py-1 border">
                    ⏱ 18–25 min
                  </span>
                  {branchAddress && (
                    <span className="bg-white text-ink rounded-full px-2.5 py-1 border">
                      {branchAddress}
                    </span>
                  )}
                </div>
              )}
              {e.variant === "muted" && (
                <p className="text-sm text-white/60">
                  El repartidor te avisa al salir.
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
