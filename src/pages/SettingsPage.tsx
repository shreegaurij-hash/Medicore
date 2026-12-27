import { useEffect, useState } from "react";
import { ShieldCheck, Database, History, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/PageHeader";
import { RoleBadge } from "@/components/StatusBadge";
import { SupabaseSetupNotice } from "@/components/SupabaseSetupNotice";
import { useAuth } from "@/hooks/useAuth";
import { getSupabaseConfigInfo } from "@/integrations/supabase/client";
import { listAuditLogs } from "@/services/audit";
import type { AuditLog } from "@/types";
import { formatDateTime } from "@/utils/format";

export function SettingsPage() {
  const { profile, user, updateProfile, configured } = useAuth();
  const configInfo = getSupabaseConfigInfo();

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [department, setDepartment] = useState(profile?.department ?? "");
  const [jobTitle, setJobTitle] = useState(profile?.job_title ?? "");
  const [emailNotifications, setEmailNotifications] = useState(
    profile?.email_notifications ?? true
  );
  const [appointmentReminders, setAppointmentReminders] = useState(
    profile?.appointment_reminders ?? true
  );
  const [saving, setSaving] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? "");
      setPhone(profile.phone ?? "");
      setDepartment(profile.department ?? "");
      setJobTitle(profile.job_title ?? "");
      setEmailNotifications(profile.email_notifications);
      setAppointmentReminders(profile.appointment_reminders);
    }
  }, [profile]);

  useEffect(() => {
    if (!configured || !user) return;
    void listAuditLogs(20)
      .then(setAuditLogs)
      .catch((err) => console.error("Audit load error:", err));
  }, [configured, user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) return;
    setSaving(true);
    const { error } = await updateProfile({
      full_name: fullName.trim() || "Staff Member",
      phone: phone.trim() || null,
      department: department.trim() || null,
      job_title: jobTitle.trim() || null,
      email_notifications: emailNotifications,
      appointment_reminders: appointmentReminders,
    });
    setSaving(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success("Profile preferences saved.");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Settings"
        description="Manage your user profile, notification preferences, Supabase connection, and audit history."
      />

      {!configured && <SupabaseSetupNotice />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Profile Card */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>User Profile</CardTitle>
                <CardDescription>Persisted in Supabase public.profiles table</CardDescription>
              </div>
              {profile && <RoleBadge role={profile.role} />}
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="s-name">Full Name</Label>
                  <Input
                    id="s-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={!configured}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-email">Email</Label>
                  <Input
                    id="s-email"
                    value={profile?.email ?? user?.email ?? ""}
                    disabled
                    className="bg-muted/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-phone">Phone</Label>
                  <Input
                    id="s-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1-555-0199"
                    disabled={!configured}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-dept">Department</Label>
                  <Input
                    id="s-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Administration"
                    disabled={!configured}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="s-title">Job Title</Label>
                  <Input
                    id="s-title"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Operations Manager"
                    disabled={!configured}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-border/70">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">Email Notifications</p>
                    <p className="text-xs text-muted-foreground">
                      Receive operational digests and patient registration notices.
                    </p>
                  </div>
                  <Switch
                    checked={emailNotifications}
                    onCheckedChange={setEmailNotifications}
                    disabled={!configured}
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">Appointment Reminders</p>
                    <p className="text-xs text-muted-foreground">
                      Notify before upcoming scheduled and confirmed appointments.
                    </p>
                  </div>
                  <Switch
                    checked={appointmentReminders}
                    onCheckedChange={setAppointmentReminders}
                    disabled={!configured}
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" disabled={!configured || saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* System Status & RBAC */}
        <div className="lg:col-span-5 space-y-5">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <CardTitle>Backend Connection</CardTitle>
              </div>
              <CardDescription>Supabase PostgreSQL & Auth status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={configInfo.configured ? "success" : "warning"}>
                  {configInfo.configured ? "Configured" : "Pending Setup"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Project URL</span>
                <span className="font-mono text-foreground">
                  {configInfo.urlPreview ?? "Missing"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Anon Public Key</span>
                <span className="font-mono text-foreground">
                  {configInfo.keyPresent ? "Present" : "Missing"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Service Role Key</span>
                <Badge variant="success">Never exposed in frontend</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-success" />
                <CardTitle>Database Role Access Matrix</CardTitle>
              </div>
              <CardDescription>Enforced via Supabase Row Level Security</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {[
                ["Admin", "Full management of hospital data, staff, doctors, and beds"],
                ["Doctor", "View patient records; create clinical records & prescriptions"],
                ["Nurse", "View clinical info; record patient vitals & assist discharges"],
                ["Receptionist", "Register patients, book appointments, manage admissions"],
                ["Patient", "View only their own linked appointments & records"],
              ].map(([role, desc]) => (
                <div
                  key={role}
                  className="flex items-start justify-between gap-3 py-1.5 border-b border-border/50 last:border-0"
                >
                  <span className="font-semibold text-foreground shrink-0 w-24">{role}</span>
                  <span className="text-muted-foreground text-right">{desc}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Audit Log */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            <CardTitle>Recent Audit Trail</CardTitle>
          </div>
          <CardDescription>
            Automatically recorded by PostgreSQL triggers on patient, clinical, appointment, and admission mutations.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {auditLogs.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              {configured ? "No audit logs recorded yet." : "Connect Supabase to view audit logs."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead>Actor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((log) => (
                  <TableRow key={log.id} className="text-xs">
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(log.created_at)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase text-[10px]">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">
                      {log.entity_type}
                    </TableCell>
                    <TableCell className="font-medium text-foreground">{log.summary}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {log.actor_email ?? "system"} ({log.actor_role ?? "system"})
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
