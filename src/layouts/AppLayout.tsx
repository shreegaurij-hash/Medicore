import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "@/components/Sidebar";
import { TopNav } from "@/components/TopNav";
import { SupabaseSetupNotice } from "@/components/SupabaseSetupNotice";
import { useAuth } from "@/hooks/useAuth";

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { configured } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="lg:pl-64 flex min-h-screen flex-col">
        <TopNav onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {!configured && (
            <div className="mb-5">
              <SupabaseSetupNotice compact />
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
