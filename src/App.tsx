import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/layouts/AppLayout";
import { AuthPage } from "@/pages/AuthPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { PatientsPage } from "@/pages/PatientsPage";
import { PatientProfilePage } from "@/pages/PatientProfilePage";
import { DoctorsPage } from "@/pages/DoctorsPage";
import { AppointmentsPage } from "@/pages/AppointmentsPage";
import { MedicalRecordsPage } from "@/pages/MedicalRecordsPage";
import { AdmissionsPage } from "@/pages/AdmissionsPage";
import { BillingPage } from "@/pages/BillingPage";
import { LaboratoryPage } from "@/pages/LaboratoryPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { Loader2 } from "lucide-react";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, configured } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Loading MediCore...
        </div>
      </div>
    );
  }

  // When Supabase is configured, enforce real session authentication.
  // When unconfigured, redirect to /auth so the user sees the clear Supabase setup guide.
  if (!configured || !user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="patients" element={<PatientsPage />} />
            <Route path="patients/:id" element={<PatientProfilePage />} />
            <Route path="doctors" element={<DoctorsPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="medical-records" element={<MedicalRecordsPage />} />
            <Route path="laboratory" element={<LaboratoryPage />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="admissions" element={<AdmissionsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          className: "font-sans text-sm rounded-xl shadow-dropdown",
        }}
      />
    </AuthProvider>
  );
}

export default App;
