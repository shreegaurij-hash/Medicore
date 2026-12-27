import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  Menu,
  LogOut,
  User,
  Settings,
  Stethoscope,
  Users,
  Activity,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_LABELS } from "@/utils/permissions";
import { formatDateTime, getInitials } from "@/utils/format";
import { globalSearch, listAuditLogs } from "@/services/audit";
import type { AuditLog } from "@/types";
import { toast } from "sonner";

interface TopNavProps {
  onOpenMobileMenu: () => void;
}

export function TopNav({ onOpenMobileMenu }: TopNavProps) {
  const { profile, user, signOut, configured } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<{
    patients: { id: string; patient_number: string; full_name: string; phone: string }[];
    doctors: { id: string; doctor_number: string; full_name: string; department: string }[];
  }>({ patients: [], doctors: [] });
  const searchRef = useRef<HTMLDivElement>(null);

  const [notifications, setNotifications] = useState<AuditLog[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!configured || !user) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults({ patients: [], doctors: [] });
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await globalSearch(trimmed);
        setResults(res);
      } catch (err) {
        console.error("Global search error:", err);
      } finally {
        setSearching(false);
      }
    }, 240);

    return () => clearTimeout(timer);
  }, [query, configured, user]);

  const handleOpenNotifications = async (open: boolean) => {
    setNotifOpen(open);
    if (open && configured && user) {
      try {
        const logs = await listAuditLogs(8);
        setNotifications(logs);
      } catch (err) {
        console.error("Notification fetch error:", err);
      }
    }
  };

  const handleLogout = async () => {
    await signOut();
    toast.success("You have been signed out.");
    navigate("/auth");
  };

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Staff User";
  const displayRole = profile?.role ? ROLE_LABELS[profile.role] : "Guest";

  const hasResults = results.patients.length > 0 || results.doctors.length > 0;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onOpenMobileMenu}
          className="lg:hidden shrink-0"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Global search */}
        <div ref={searchRef} className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search patients, IDs, or doctors..."
            className="h-9 w-full rounded-lg border border-border bg-background/80 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground/80 transition-colors focus:bg-card focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-ring/25"
            aria-label="Global search"
          />

          {searchOpen && query.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-border bg-card p-2 shadow-dropdown animate-fade-in">
              {!configured ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  Connect Supabase to enable live hospital search.
                </p>
              ) : searching ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">Searching...</p>
              ) : !hasResults ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  No matching patients or doctors found for “{query}”.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {results.patients.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Patients
                      </p>
                      {results.patients.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery("");
                            navigate(`/patients/${p.id}`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted transition-colors"
                        >
                          <Users className="h-4 w-4 text-primary shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-foreground truncate">{p.full_name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {p.patient_number} · {p.phone}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {results.doctors.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Doctors
                      </p>
                      {results.doctors.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery("");
                            navigate(`/doctors`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted transition-colors"
                        >
                          <Stethoscope className="h-4 w-4 text-info shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-foreground truncate">{d.full_name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {d.doctor_number} · {d.department}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Notifications dropdown */}
        <DropdownMenu open={notifOpen} onOpenChange={handleOpenNotifications}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative text-slate-600 hover:text-foreground"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {notifications.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-card" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Recent Hospital Activity</span>
              <Activity className="h-3.5 w-3.5 text-primary" />
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifications.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                {configured
                  ? "No recent activity logs yet."
                  : "Connect Supabase to view live audit notifications."}
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="px-3 py-2.5 border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                  >
                    <p className="text-xs font-medium text-foreground leading-snug">{n.summary}</p>
                    <p className="text-[10.5px] text-muted-foreground mt-1">
                      {n.actor_role ? `${n.actor_role.toUpperCase()} · ` : ""}
                      {formatDateTime(n.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="h-5 w-px bg-border mx-1 hidden sm:block" />

        {/* Profile menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-lg p-1 pr-2 hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-ring/30"
            >
              <Avatar className="h-8 w-8 border border-coral-100">
                <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
              </Avatar>
              <div className="hidden sm:flex flex-col items-start text-left leading-tight">
                <span className="text-xs font-semibold text-foreground max-w-[140px] truncate">
                  {displayName}
                </span>
                <span className="text-[10.5px] text-muted-foreground">{displayRole}</span>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-0.5">
                <p className="text-xs font-semibold text-foreground">{displayName}</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {profile?.email || user?.email || "Not signed in"}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/settings")}>
              <User className="h-4 w-4 text-muted-foreground" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/settings")}>
              <Settings className="h-4 w-4 text-muted-foreground" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive focus:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
