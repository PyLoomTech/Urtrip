import { AdminRoleGate } from "@/components/admin/AdminRoleGate";
import { ItinerariesManager } from "@/components/admin/ItinerariesManager";

export default function AdminItinerariesPage() {
  return (
    <AdminRoleGate permission="itineraries:manage">
      <ItinerariesManager />
    </AdminRoleGate>
  );
}
