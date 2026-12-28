import { Suspense } from "react";
import {
  CheckCircle2,
  Inbox,
  MapPin,
  Package,
  PhoneCall,
  Sparkles,
} from "lucide-react";
import { StatusBadge } from "@/components/admin/AdminUiHelpers";
import {
  Card,
  CardContent,
  ErrorMessage,
  LinkButton,
  LoadingIndicator,
  SectionHeading,
} from "@/components/ui";
import { hasPermission } from "@/lib/auth/rbac";
import { getAdminSessionStatus } from "@/services/admin-auth.service";
import { fetchDashboardMetrics } from "@/services/admin-cms.service";

async function DashboardContent() {
  const [session, { metrics, recentEnquiries, configured }] = await Promise.all([
    getAdminSessionStatus(),
    fetchDashboardMetrics(),
  ]);

  const role = session.role;
  const canManagePackages = hasPermission(role, "packages:manage");
  const canManageDestinations = hasPermission(role, "destinations:manage");
  const canManageGallery = hasPermission(role, "gallery:manage");
  const canManageEnquiries = hasPermission(role, "enquiries:manage");

  const statCards = [
    { label: "Total Enquiries", value: metrics.totalEnquiries, icon: Inbox },
    { label: "New Enquiries", value: metrics.newEnquiries, icon: Sparkles },
    {
      label: "Contacted Enquiries",
      value: metrics.contactedEnquiries,
      icon: PhoneCall,
    },
    {
      label: "Converted Enquiries",
      value: metrics.convertedEnquiries,
      icon: CheckCircle2,
    },
    {
      label: "Published Packages",
      value: metrics.publishedPackages,
      icon: Package,
    },
    {
      label: "Published Destinations",
      value: metrics.publishedDestinations,
      icon: MapPin,
    },
  ];

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="UrTrip CMS Overview"
        title="Administration Dashboard"
        subtitle="Live operational metrics from Supabase PostgreSQL."
      />

      {!configured ? (
        <ErrorMessage
          title="Supabase Service Role Not Configured"
          description="Set SUPABASE_SERVICE_ROLE_KEY in .env.local and run migrations 0001–0005 to enable live CMS metrics."
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-forest">
                    {stat.value}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-ink">Quick Actions</h2>
            <p className="text-xs text-ink-muted">
              Available modules based on your assigned role ({role}).
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {canManagePackages ? (
              <LinkButton href="/admin/packages" variant="primary" size="sm">
                Manage Packages
              </LinkButton>
            ) : null}
            {canManageDestinations ? (
              <LinkButton href="/admin/destinations" variant="outline" size="sm">
                Manage Destinations
              </LinkButton>
            ) : null}
            {canManageGallery ? (
              <LinkButton href="/admin/gallery" variant="outline" size="sm">
                Upload Gallery Media
              </LinkButton>
            ) : null}
            {canManageEnquiries ? (
              <LinkButton href="/admin/enquiries" variant="accent" size="sm">
                Review Enquiries
              </LinkButton>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Recent Enquiries (shown only to roles with enquiries:manage) */}
      {canManageEnquiries ? (
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">Recent Enquiries</h2>
              <LinkButton href="/admin/enquiries" variant="ghost" size="sm">
                View All Enquiries
              </LinkButton>
            </div>

            {recentEnquiries.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">
                No customer enquiries recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-ink-muted">
                      <th className="py-2.5 pr-4">Customer</th>
                      <th className="py-2.5 pr-4">City</th>
                      <th className="py-2.5 pr-4">Destination</th>
                      <th className="py-2.5 pr-4">Travellers</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {recentEnquiries.map((enq) => (
                      <tr key={String(enq.id)}>
                        <td className="py-3 pr-4 font-medium text-ink">
                          {String(enq.full_name)}
                          <div className="text-xs text-ink-muted">
                            {String(enq.whatsapp_number)}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-ink-muted">
                          {String(enq.travelling_from)}
                        </td>
                        <td className="py-3 pr-4 text-ink">
                          {String(enq.preferred_destination)}
                        </td>
                        <td className="py-3 pr-4 text-ink-muted">
                          {String(enq.number_of_travellers)}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={String(enq.enquiry_status)} />
                        </td>
                        <td className="py-3 text-xs text-ink-muted">
                          {String(enq.created_at).slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<LoadingIndicator message="Loading dashboard metrics..." />}>
      <DashboardContent />
    </Suspense>
  );
}
