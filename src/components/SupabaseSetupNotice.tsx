import { Database, AlertCircle, Copy, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const ENV_SNIPPET = `VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key`;

export function SupabaseSetupNotice({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard.writeText(ENV_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (compact) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-warning-soft px-4 py-3 text-xs text-amber-900">
        <AlertCircle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold">Supabase backend not configured</p>
          <p className="text-amber-800/90 leading-relaxed">
            Set <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px]">VITE_SUPABASE_URL</code> and{" "}
            <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px]">VITE_SUPABASE_ANON_KEY</code> in{" "}
            <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px]">.env.local</code>, then run the SQL migrations in{" "}
            <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px]">supabase/migrations/</code> and{" "}
            <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px]">supabase/seed.sql</code>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-200/80 bg-card p-6 shadow-card space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning">
          <Database className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground">Connect Your Supabase Project</h3>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            MediCore uses real Supabase PostgreSQL and Auth with no mock or localStorage backend. Add your credentials to activate login and database workflows.
          </p>
        </div>
      </div>
      <div className="space-y-2 text-xs text-foreground/90">
        <div className="flex items-center justify-between">
          <span className="font-medium">1. Create <code className="font-mono text-[11px] bg-muted px-1.5 py-0.5 rounded">.env.local</code> in project root</span>
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <pre className="rounded-lg border border-border bg-slate-950 p-3 text-[11px] text-slate-100 overflow-x-auto font-mono">
          {ENV_SNIPPET}
        </pre>
        <ol className="list-decimal list-inside space-y-1 text-muted-foreground pt-1 leading-relaxed">
          <li>Run <code className="font-mono text-[11px] text-foreground">supabase/migrations/0001_initial_schema.sql</code> in Supabase SQL Editor.</li>
          <li>Run <code className="font-mono text-[11px] text-foreground">supabase/migrations/0002_rls_and_audit.sql</code> to enable RLS and audit triggers.</li>
          <li>Run <code className="font-mono text-[11px] text-foreground">supabase/seed.sql</code> to populate 20 patients, 8 doctors, 24 beds, 15 appointments, records & admissions.</li>
          <li>Restart <code className="font-mono text-[11px] text-foreground">npm run dev</code> and sign in or create an account.</li>
        </ol>
      </div>
    </div>
  );
}
