import { AdminRoleGate } from "@/components/admin/AdminRoleGate";
import { EnquiriesManager } from "@/components/admin/EnquiriesManager";

export default function AdminEnquiriesPage() {
  return (
    <AdminRoleGate permission="enquiries:manage">
      <EnquiriesManager />
    </AdminRoleGate>
  );
}
