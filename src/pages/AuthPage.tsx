import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  ShieldCheck,
  Activity,
  CalendarCheck2,
  FileHeart,
  Copy,
  Check,
  KeyRound,
  ArrowUpLeft,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SupabaseSetupNotice } from "@/components/SupabaseSetupNotice";
import { useAuth } from "@/hooks/useAuth";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signupSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

const DEMO_EMAIL = "medicore.demo@example.com";
const DEMO_PASSWORD = "MediCoreDemo@2026!";

export function AuthPage() {
  const { user, loading, configured, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [copiedField, setCopiedField] = useState<"email" | "password" | null>(null);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });

  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  const onLogin = async (values: LoginFormValues) => {
    setSubmitting(true);
    const { error } = await signIn(values.email, values.password);
    setSubmitting(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success("Welcome back to MediCore.");
    navigate("/");
  };

  const onSignup = async (values: SignupFormValues) => {
    setSubmitting(true);
    const { error, needsConfirmation } = await signUp(
      values.email,
      values.password,
      values.fullName
    );
    setSubmitting(false);
    if (error) {
      toast.error(error);
      return;
    }
    if (needsConfirmation) {
      toast.success("Account created! Please check your email to confirm before signing in.");
      setTab("signin");
    } else {
      toast.success("Account created! Welcome to MediCore.");
      navigate("/");
    }
  };

  const handleCopyCredential = async (field: "email" | "password", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedField(field);
    toast.success(`Demo ${field} copied to clipboard.`);
    window.setTimeout(() => {
      setCopiedField((current) => (current === field ? null : current));
    }, 1800);
  };

  const handleUseDemoAccount = () => {
    setTab("signin");
    loginForm.setValue("email", DEMO_EMAIL, { shouldDirty: true, shouldValidate: true });
    loginForm.setValue("password", DEMO_PASSWORD, { shouldDirty: true, shouldValidate: true });
    toast.success("Demo credentials filled in. Click “Sign in to workspace” to continue.");
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background">
      {/* Left: Visual architectural panel */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-slate-900">
        <img
          src="/images/auth-clinic.jpg"
          alt="Modern sunlit MediCore clinic atrium"
          className="absolute inset-0 h-full w-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-slate-900/20" />
        {/* Subtle geometric cross overlay */}
        <div className="pointer-events-none absolute right-10 top-10 h-28 w-28 rounded-2xl border border-white/25 bg-white/5 backdrop-blur-[2px]" />

        <div className="relative z-10 p-10">
          <div className="inline-flex items-center gap-2.5 rounded-xl bg-white/95 px-3.5 py-2 shadow-card">
            <Logo />
          </div>
        </div>

        <div className="relative z-10 p-10 xl:p-14 space-y-6 max-w-xl">
          <div className="space-y-2.5">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
              Clinical Testing Environment
            </p>
            <h1 className="text-3xl xl:text-4xl font-bold tracking-tight text-white leading-[1.15]">
              Calm, connected workflows for modern hospital teams.
            </h1>
            <p className="text-sm text-slate-200/90 leading-relaxed">
              Manage patient profiles, clinician schedules, appointments, medical records, vitals, prescriptions, and ward bed allocations backed by PostgreSQL integrity and row-level security.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { icon: CalendarCheck2, label: "Conflict-free", sub: "Smart scheduling" },
              { icon: FileHeart, label: "Allergy-aware", sub: "Rx safety prompts" },
              { icon: Activity, label: "Live bed map", sub: "Atomic allocation" },
            ].map(({ icon: Icon, label, sub }) => (
              <div
                key={label}
                className="rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm"
              >
                <Icon className="h-4 w-4 text-coral-300 mb-2" />
                <p className="text-xs font-semibold text-white">{label}</p>
                <p className="text-[11px] text-slate-300">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Auth form */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-12 sm:px-12 bg-background bg-geo-lines">
        <div className="mx-auto w-full max-w-[420px] space-y-6">
          <div className="lg:hidden mb-2">
            <Logo />
          </div>

          {!configured && <SupabaseSetupNotice />}

          <div className="rounded-2xl border border-border bg-card p-7 shadow-card space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Access MediCore
              </h2>
              <p className="text-xs text-muted-foreground">
                Sign in with your Supabase-authenticated hospital account.
              </p>
            </div>

            <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Create Account</TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email">Email address</Label>
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@hospital.test"
                      {...loginForm.register("email")}
                    />
                    {loginForm.formState.errors.email && (
                      <p className="text-xs text-destructive">
                        {loginForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="••••••••"
                      {...loginForm.register("password")}
                    />
                    {loginForm.formState.errors.password && (
                      <p className="text-xs text-destructive">
                        {loginForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitting || !configured}
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Sign in to workspace
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={signupForm.handleSubmit(onSignup)} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-name">Full name</Label>
                    <Input
                      id="signup-name"
                      placeholder="Dr. Kavitha Reddy"
                      {...signupForm.register("fullName")}
                    />
                    {signupForm.formState.errors.fullName && (
                      <p className="text-xs text-destructive">
                        {signupForm.formState.errors.fullName.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email">Email address</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@hospital.test"
                      {...signupForm.register("email")}
                    />
                    {signupForm.formState.errors.email && (
                      <p className="text-xs text-destructive">
                        {signupForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      {...signupForm.register("password")}
                    />
                    {signupForm.formState.errors.password && (
                      <p className="text-xs text-destructive">
                        {signupForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    New self-registered accounts start with the <strong className="text-foreground">Patient</strong> role for security. An administrator can assign staff roles in the Supabase <code className="font-mono text-[10.5px]">profiles</code> table.
                  </p>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitting || !configured}
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Create account
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            {/* Demo Account Section */}
            <div className="rounded-xl border border-coral-100 bg-[#FFFBFB] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-coral-50 text-[#E25349]">
                    <KeyRound className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-semibold text-foreground leading-tight">
                      Demo Account
                    </h3>
                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                      Use these credentials to explore MediCore
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#2B8A6E]/25 bg-[#2B8A6E]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#2B8A6E]">
                  Ready
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Email
                    </p>
                    <p className="font-mono text-xs text-foreground truncate select-all">
                      {DEMO_EMAIL}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleCopyCredential("email", DEMO_EMAIL)}
                    className="h-7 shrink-0 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted"
                    aria-label="Copy demo email"
                  >
                    {copiedField === "email" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2B8A6E]" />
                        <span className="text-[#2B8A6E]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Password
                    </p>
                    <p className="font-mono text-xs text-foreground truncate select-all">
                      {DEMO_PASSWORD}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleCopyCredential("password", DEMO_PASSWORD)}
                    className="h-7 shrink-0 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted"
                    aria-label="Copy demo password"
                  >
                    {copiedField === "password" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2B8A6E]" />
                        <span className="text-[#2B8A6E]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <Button
                type="button"
                variant="soft"
                onClick={handleUseDemoAccount}
                className="w-full h-8 text-xs font-semibold text-[#E25349] border-coral-200/80 bg-coral-50 hover:bg-coral-100/80"
              >
                <ArrowUpLeft className="h-3.5 w-3.5" />
                Use Demo Account
              </Button>
            </div>

            <div className="pt-3 border-t border-border/70 flex items-center gap-2 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0" />
              <span>Row Level Security enforced · Synthetic data testing only</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
