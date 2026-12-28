import { AdminRoleGate } from "@/components/admin/AdminRoleGate";
import { ContentManager } from "@/components/admin/ContentManager";

export default function AdminContentPage() {
  return (
    <AdminRoleGate permission="content:manage">
      <ContentManager />
    </AdminRoleGate>
  );
}
