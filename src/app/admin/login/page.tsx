import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { BrandMark, LoadingIndicator } from "@/components/ui";
import { isSupabasePublicConfigured } from "@/lib/env";

async function AdminLoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const resolved = await searchParams;
  const nextPath = resolved.next || "/admin/dashboard";
  const supabaseConfigured = isSupabasePublicConfigured();

  return (
    <AdminLoginForm
      supabaseConfigured={supabaseConfigured}
      nextPath={nextPath}
    />
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
      <div className="mb-8">
        <BrandMark href="/en" tagline="UrTrip Admin Portal" />
      </div>
      <Suspense
        fallback={<LoadingIndicator message="Loading administrator login..." />}
      >
        <AdminLoginContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
