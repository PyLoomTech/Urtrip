import { Suspense } from "react";
import { AdminRoleGate } from "@/components/admin/AdminRoleGate";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { LoadingIndicator } from "@/components/ui";
import { getAdminSessionStatus } from "@/services/admin-auth.service";

async function SettingsContent() {
  const session = await getAdminSessionStatus();
  return <SettingsManager isSuperAdmin={session.role === "SUPER_ADMIN"} />;
}

export default function AdminSettingsPage() {
  return (
    <AdminRoleGate permission="settings:site">
      <Suspense fallback={<LoadingIndicator message="Loading settings..." />}>
        <SettingsContent />
      </Suspense>
    </AdminRoleGate>
  );
}
