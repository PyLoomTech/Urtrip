import { Suspense } from "react";
import { ErrorMessage, LinkButton, LoadingIndicator } from "@/components/ui";
import { hasPermission, type AdminPermission } from "@/lib/auth/rbac";
import { getAdminSessionStatus } from "@/services/admin-auth.service";

async function RoleCheck({
  permission,
  children,
}: {
  permission: AdminPermission;
  children: React.ReactNode;
}) {
  const session = await getAdminSessionStatus();

  if (!hasPermission(session.role, permission)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <ErrorMessage
          title="Permission Required"
          description={`Your current role (${session.role ?? "NONE"}) does not permit access to this CMS module.`}
          action={
            <LinkButton href="/admin/dashboard" variant="outline">
              Return to Dashboard
            </LinkButton>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}

export function AdminRoleGate({
  permission,
  children,
}: {
  permission: AdminPermission;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<LoadingIndicator message="Verifying permissions..." />}>
      <RoleCheck permission={permission}>{children}</RoleCheck>
    </Suspense>
  );
}
