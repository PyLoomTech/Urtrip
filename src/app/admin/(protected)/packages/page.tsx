import { AdminRoleGate } from "@/components/admin/AdminRoleGate";
import { PackagesManager } from "@/components/admin/PackagesManager";

export default function AdminPackagesPage() {
  return (
    <AdminRoleGate permission="packages:manage">
      <PackagesManager />
    </AdminRoleGate>
  );
}
