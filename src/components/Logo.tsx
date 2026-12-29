import { cn } from "@/lib/utils";

interface LogoProps {
  compact?: boolean;
  className?: string;
}

export function Logo({ compact = false, className }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 4.5V19.5M4.5 12H19.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="19" cy="5" r="2.2" fill="#FFFFFF" fillOpacity="0.88" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-[17px] font-bold tracking-tight text-foreground">
            Medi<span className="text-primary">Core</span>
          </span>
          <span className="text-[9.5px] font-medium uppercase tracking-[0.07em] text-muted-foreground mt-0.5 whitespace-nowrap">
            Multispeciality Hospital
          </span>
        </div>
      )}
    </div>
  );
}
