import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Stethoscope,
  CalendarDays,
  BedDouble,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Clock,
  Activity,
  UserPlus,
  CalendarPlus,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { AppointmentStatusBadge } from "@/components/StatusBadge";
import { DashboardSkeleton } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { useAuth } from "@/hooks/useAuth";
import { fetchDashboardMetrics, type DashboardMetrics } from "@/services/dashboard";
import { formatDate, formatDateTime, formatTime, getInitials } from "@/utils/format";
import { toast } from "sonner";

export function DashboardPage() {
  const { configured, user, profile } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!configured || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const metrics = await fetchDashboardMetrics();
      setData(metrics);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load dashboard data.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [configured, user]);

  useEffect(() => {
    void load();
  }, [load]);

  const greetingName = profile?.full_name?.split(" ")[0] || "there";

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={`Good day, ${greetingName}`}
        description="Real-time overview of hospital operations, appointments, admissions, and patient activity."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={loading || !configured}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/patients")}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register Patient
            </Button>
            <Button size="sm" onClick={() => navigate("/appointments")}>
              <CalendarPlus className="h-3.5 w-3.5" />
              Book Appointment
            </Button>
          </>
        }
      />

      {!configured ? (
        <EmptyState
          icon={Activity}
          title="Connect Supabase to view live dashboard metrics"
          description="Once your Supabase URL, anon key, migrations, and seed data are applied, this dashboard will display real-time patient, doctor, appointment, bed, and audit statistics."
        />
      ) : loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <EmptyState
          icon={Activity}
          title="Unable to load dashboard statistics"
          description={error}
          action={
            <Button size="sm" onClick={() => void load()}>
              Try again
            </Button>
          }
        />
      ) : data ? (
        <>
          {/* 5 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              label="Total Patients"
              value={data.totalPatients}
              sublabel="Active patient records"
              icon={Users}
              tone="coral"
            />
            <StatCard
              label="Total Doctors"
              value={data.totalDoctors}
              sublabel="Active clinicians"
              icon={Stethoscope}
              tone="info"
            />
            <StatCard
              label="Today's Appointments"
              value={data.todaysAppointments}
              sublabel="Non-cancelled visits"
              icon={CalendarDays}
              tone="default"
            />
            <StatCard
              label="Admitted Patients"
              value={data.currentlyAdmitted}
              sublabel="Currently inpatient"
              icon={BedDouble}
              tone="coral"
            />
            <StatCard
              label="Available Beds"
              value={data.availableBeds}
              sublabel={`of ${data.totalBeds} total ward beds`}
              icon={CheckCircle2}
              tone="success"
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Patient Registration Trends</CardTitle>
                  <CardDescription>New registrations over the last 6 months</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-[270px] pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.registrationTrend}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="coralFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E25349" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#E25349" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAEFF4" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 12, fill: "#647082" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: "#647082" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #E8ECF1",
                        borderRadius: "10px",
                        fontSize: "12px",
                        boxShadow: "0 6px 20px rgba(16,24,40,0.08)",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="registrations"
                      name="Registrations"
                      stroke="#E25349"
                      strokeWidth={2.2}
                      fillOpacity={1}
                      fill="url(#coralFill)"
                      activeDot={{ r: 5, fill: "#E25349", stroke: "#fff", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Appointment Breakdown</CardTitle>
                <CardDescription>Distribution by current status</CardDescription>
              </CardHeader>
              <CardContent className="h-[270px] pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.appointmentsByStatus}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    barCategoryGap="24%"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAEFF4" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#647082" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: "#647082" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "#F7F8FA" }}
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #E8ECF1",
                        borderRadius: "10px",
                        fontSize: "12px",
                        boxShadow: "0 6px 20px rgba(16,24,40,0.08)",
                      }}
                    />
                    <Bar dataKey="count" name="Appointments" radius={[6, 6, 0, 0]}>
                      {data.appointmentsByStatus.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Lower Lists Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Upcoming Appointments */}
            <Card className="lg:col-span-6">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Upcoming Appointments</CardTitle>
                  <CardDescription>Next scheduled and confirmed visits</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-primary hover:text-coral-700"
                  onClick={() => navigate("/appointments")}
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent>
                {data.upcomingAppointments.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No upcoming appointments scheduled.
                  </p>
                ) : (
                  <div className="divide-y divide-border/70">
                    {data.upcomingAppointments.map((appt) => (
                      <div
                        key={appt.id}
                        className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex flex-col items-center justify-center rounded-lg bg-muted/70 px-2.5 py-1.5 text-center shrink-0 min-w-[66px]">
                            <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                              {formatDate(appt.appointment_date, "MMM d")}
                            </span>
                            <span className="text-xs font-semibold text-foreground tabular-nums">
                              {formatTime(appt.start_time)}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => navigate(`/patients/${appt.patient_id}`)}
                              className="text-sm font-medium text-foreground hover:text-primary truncate block text-left"
                            >
                              {appt.patient?.full_name ?? "Patient"}
                            </button>
                            <p className="text-xs text-muted-foreground truncate">
                              {appt.doctor?.full_name ?? "Doctor"} · {appt.department}
                            </p>
                          </div>
                        </div>
                        <AppointmentStatusBadge status={appt.status} />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Patient Registrations */}
            <Card className="lg:col-span-3">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Recent Patients</CardTitle>
                  <CardDescription>Latest registrations</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs px-2 text-primary"
                  onClick={() => navigate("/patients")}
                >
                  All
                </Button>
              </CardHeader>
              <CardContent>
                {data.recentPatients.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No patients registered yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.recentPatients.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigate(`/patients/${p.id}`)}
                        className="flex w-full items-center gap-3 rounded-lg p-1.5 -mx-1.5 hover:bg-muted/60 transition-colors text-left"
                      >
                        <Avatar className="h-9 w-9 border border-border">
                          <AvatarFallback>{getInitials(p.full_name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">
                            {p.full_name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {p.patient_number} · {formatDate(p.registration_date, "MMM d")}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Hospital Activity */}
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Live audit log stream</CardDescription>
              </CardHeader>
              <CardContent>
                {data.recentActivity.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No audit entries recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.recentActivity.slice(0, 6).map((log) => (
                      <div key={log.id} className="flex items-start gap-2.5">
                        <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground leading-snug">
                            {log.summary}
                          </p>
                          <p className="text-[10.5px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Clock className="h-3 w-3" />
                            {formatDateTime(log.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
