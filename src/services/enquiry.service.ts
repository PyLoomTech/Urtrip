import { Resend } from "resend";
import { getServerEnv } from "@/lib/env.server";
import { logSecurityEvent } from "@/lib/security/logger";
import { stripCrlf } from "@/lib/security/sanitize";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { EnquiryInput } from "@/lib/validation/schemas";

export interface EnquirySubmissionResult {
  ok: boolean;
  enquiryId: string | null;
  storedInDatabase: boolean;
  emailStatus: "sent" | "failed" | "skipped";
  message: string;
}

export async function submitCustomerEnquiry(
  input: EnquiryInput
): Promise<EnquirySubmissionResult> {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    return {
      ok: false,
      enquiryId: null,
      storedInDatabase: false,
      emailStatus: "skipped",
      message:
        "Enquiry storage is not connected yet. Please configure Supabase credentials or contact us directly on WhatsApp.",
    };
  }

  // Duplicate submission guard (same WhatsApp + destination within 5 minutes)
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: recentDup } = await adminClient
    .from("enquiries")
    .select("id")
    .eq("whatsapp_number", input.whatsappNumber)
    .eq("preferred_destination", input.preferredDestination)
    .gte("created_at", fiveMinAgo)
    .limit(1)
    .maybeSingle();

  if (recentDup) {
    return {
      ok: true,
      enquiryId: recentDup.id as string,
      storedInDatabase: true,
      emailStatus: "skipped",
      message:
        "We have already received your recent enquiry and our UrTrip team will reach out shortly.",
    };
  }

  const { data: inserted, error: insertError } = await adminClient
    .from("enquiries")
    .insert({
      full_name: input.fullName,
      whatsapp_number: input.whatsappNumber,
      travelling_from: input.travellingFrom,
      preferred_destination: input.preferredDestination,
      travel_date: input.travelDate || null,
      number_of_travellers: input.numberOfTravellers,
      estimated_budget_inr: input.estimatedBudgetInr ?? null,
      additional_requirements: input.additionalRequirements ?? null,
      package_slug: input.packageSlug ?? null,
      locale: input.locale,
      source_page: input.sourcePage ?? null,
      enquiry_status: "new",
      email_status: "pending",
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    return {
      ok: false,
      enquiryId: null,
      storedInDatabase: false,
      emailStatus: "skipped",
      message:
        insertError?.message || "Unable to save your enquiry at this moment.",
    };
  }

  const enquiryId = inserted.id as string;
  const serverEnv = getServerEnv();

  let emailStatus: "sent" | "failed" | "skipped" = "skipped";
  let emailError: string | null = null;

  if (
    serverEnv.RESEND_API_KEY &&
    serverEnv.ENQUIRY_NOTIFICATION_TO &&
    serverEnv.ENQUIRY_NOTIFICATION_FROM
  ) {
    try {
      const resend = new Resend(serverEnv.RESEND_API_KEY);
      const safeDest = stripCrlf(input.preferredDestination);
      const safeName = stripCrlf(input.fullName);
      const { error: sendError } = await resend.emails.send({
        from: serverEnv.ENQUIRY_NOTIFICATION_FROM,
        to: serverEnv.ENQUIRY_NOTIFICATION_TO,
        subject: `New UrTrip Enquiry: ${safeDest} (${safeName})`,
        text: [
          `Enquiry ID: ${enquiryId}`,
          `Full Name: ${safeName}`,
          `WhatsApp: ${stripCrlf(input.whatsappNumber)}`,
          `Travelling From: ${stripCrlf(input.travellingFrom)}`,
          `Preferred Destination: ${safeDest}`,
          `Travel Date: ${stripCrlf(input.travelDate || "Flexible")}`,
          `Travellers: ${input.numberOfTravellers}`,
          `Estimated Budget (INR): ${input.estimatedBudgetInr ?? "Not specified"}`,
          `Package Slug: ${stripCrlf(input.packageSlug || "Custom / General")}`,
          `Language: ${input.locale.toUpperCase()}`,
          `Requirements: ${input.additionalRequirements || "None"}`,
        ].join("\n"),
      });

      if (sendError) {
        emailStatus = "failed";
        emailError = sendError.message;
        logSecurityEvent({
          event: "enquiry.email_failed",
          level: "warn",
          detail: { enquiryId, reason: sendError.message },
        });
      } else {
        emailStatus = "sent";
      }
    } catch (err) {
      emailStatus = "failed";
      emailError =
        err instanceof Error ? err.message : "Unknown email delivery error";
    }
  }

  await adminClient
    .from("enquiries")
    .update({
      email_status: emailStatus,
      email_error: emailError,
    })
    .eq("id", enquiryId);

  return {
    ok: true,
    enquiryId,
    storedInDatabase: true,
    emailStatus,
    message:
      "Thank you! Your enquiry has been saved and our UrTrip travel team will send a personalized quotation shortly.",
  };
}
