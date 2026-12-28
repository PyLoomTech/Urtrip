import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/services/admin-auth.service";
import { escapeCsvCell } from "@/services/admin-cms.service";
import { recordAuditLog } from "@/services/audit.service";

export async function GET(request: Request) {
  const guard = await requireAdminApi("enquiries:export", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? "all";
  const destination = (searchParams.get("destination") ?? "").trim();
  const dateFrom = searchParams.get("dateFrom") ?? "";
  const dateTo = searchParams.get("dateTo") ?? "";

  let query = db
    .from("enquiries")
    .select(
      "id, full_name, whatsapp_number, travelling_from, preferred_destination, travel_date, number_of_travellers, estimated_budget_inr, enquiry_status, locale, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(2000);

  if (status !== "all") query = query.eq("enquiry_status", status);
  if (destination && destination !== "all") {
    query = query.ilike("preferred_destination", `%${destination}%`);
  }
  if (dateFrom) query = query.gte("created_at", `${dateFrom}T00:00:00.000Z`);
  if (dateTo) query = query.lte("created_at", `${dateTo}T23:59:59.999Z`);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const headers = [
    "Enquiry ID",
    "Customer Name",
    "WhatsApp Number",
    "City",
    "Preferred Destination",
    "Travel Date",
    "Travellers",
    "Estimated Budget (INR)",
    "Status",
    "Locale",
    "Submitted At",
  ];

  const rows = (data ?? []).map((row) =>
    [
      row.id,
      row.full_name,
      row.whatsapp_number,
      row.travelling_from,
      row.preferred_destination,
      row.travel_date,
      row.number_of_travellers,
      row.estimated_budget_inr,
      row.enquiry_status,
      row.locale,
      row.created_at,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

  await recordAuditLog(guard.actor, {
    action: "enquiry.export_csv",
    entityType: "enquiry",
    summary: `Exported ${(data ?? []).length} enquiry records to CSV`,
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="urtrip-enquiries-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
