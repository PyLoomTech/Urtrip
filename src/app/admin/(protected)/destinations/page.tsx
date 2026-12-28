import { AdminRoleGate } from "@/components/admin/AdminRoleGate";
import { DestinationsManager } from "@/components/admin/DestinationsManager";

export default function AdminDestinationsPage() {
  return (
    <AdminRoleGate permission="destinations:manage">
      <DestinationsManager />
    </AdminRoleGate>
  );
}
