import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { LoadingIndicator } from "@/components/ui";
import { getAdminSessionStatus } from "@/services/admin-auth.service";

async function ProtectedAdminGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSessionStatus();

  if (!session.authenticated || !session.isAuthorizedAdmin) {
    redirect("/admin/login");
  }

  return (
    <AdminShell adminEmail={session.email} adminRole={session.role}>
      {children}
    </AdminShell>
  );
}

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-20">
          <LoadingIndicator message="Verifying administrator session..." />
        </div>
      }
    >
      <ProtectedAdminGuard>{children}</ProtectedAdminGuard>
    </Suspense>
  );
}
