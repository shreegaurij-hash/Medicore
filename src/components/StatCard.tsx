import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: "default" | "coral" | "success" | "info";
  className?: string;
}

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = "default",
  className,
}: StatCardProps) {
  const iconStyles = {
    default: "bg-slate-100 text-slate-700",
    coral: "bg-coral-50 text-primary",
    success: "bg-success-soft text-success",
    info: "bg-info-soft text-info",
  };

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border border-border bg-card p-5 shadow-card transition-all duration-150 hover:shadow-card-hover hover:border-slate-300/80",
        className
      )}
    >
      {/* Subtle geometric accent circle */}
      <div
        className={cn(
          "pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-[0.06] transition-transform duration-300 group-hover:scale-110",
          tone === "coral"
            ? "bg-primary"
            : tone === "success"
            ? "bg-success"
            : tone === "info"
            ? "bg-info"
            : "bg-slate-900"
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-3xl font-bold tracking-tight text-foreground tabular-nums font-display">
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
            iconStyles[tone]
          )}
        >
          <Icon className="h-[19px] w-[19px]" />
        </div>
      </div>
      {sublabel && (
        <p className="mt-3 text-xs text-muted-foreground flex items-center gap-1.5">
          <span
            className={cn(
              "inline-block h-1.5 w-1.5 rounded-full",
              tone === "coral"
                ? "bg-primary"
                : tone === "success"
                ? "bg-success"
                : tone === "info"
                ? "bg-info"
                : "bg-slate-400"
            )}
          />
          {sublabel}
        </p>
      )}
    </div>
  );
}
