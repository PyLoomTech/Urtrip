import { AdminRoleGate } from "@/components/admin/AdminRoleGate";
import { GalleryManager } from "@/components/admin/GalleryManager";

export default function AdminGalleryPage() {
  return (
    <AdminRoleGate permission="gallery:manage">
      <GalleryManager />
    </AdminRoleGate>
  );
}
