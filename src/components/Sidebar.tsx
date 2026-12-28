import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarDays,
  FileText,
  BedDouble,
  ReceiptIndianRupee,
  FlaskConical,
  Settings,
  X,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_LABELS } from "@/utils/permissions";

export const NAV_ITEMS = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Patients", to: "/patients", icon: Users },
  { label: "Doctors", to: "/doctors", icon: Stethoscope },
  { label: "Appointments", to: "/appointments", icon: CalendarDays },
  { label: "Medical Records", to: "/medical-records", icon: FileText },
  { label: "Laboratory", to: "/laboratory", icon: FlaskConical },
  { label: "Billing", to: "/billing", icon: ReceiptIndianRupee },
  { label: "Admissions", to: "/admissions", icon: BedDouble },
  { label: "Settings", to: "/settings", icon: Settings },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { profile, configured } = useAuth();

  const content = (
    <div className="flex h-full flex-col bg-card border-r border-border">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-border/70">
        <NavLink to="/" onClick={onCloseMobile} className="focus:outline-none">
          <Logo />
        </NavLink>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">
          Clinical Workspace
        </p>
        {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150",
                isActive
                  ? "bg-coral-50 text-coral-700"
                  : "text-slate-600 hover:bg-muted/80 hover:text-foreground"
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-primary" />
                )}
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-colors",
                    isActive
                      ? "text-primary"
                      : "text-slate-400 group-hover:text-slate-600"
                  )}
                />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer status card */}
      <div className="p-3 border-t border-border/70">
        <div className="rounded-lg bg-muted/50 border border-border/70 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  configured ? "bg-success" : "bg-warning"
                )}
              />
              {configured ? "Supabase Connected" : "Setup Required"}
            </span>
            <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            {profile
              ? `Signed in as ${ROLE_LABELS[profile.role]}`
              : "Synthetic test environment · Non-clinical use only"}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {content}
      </aside>

      {/* Mobile overlay drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-dropdown">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
