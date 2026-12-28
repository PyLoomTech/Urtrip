import { NextResponse } from "next/server";
import {
  extractClientIp,
  parseBoundedJson,
  verifySameOriginRequest,
} from "@/lib/security/csrf";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { enquiryInputSchema } from "@/lib/validation/schemas";
import { submitCustomerEnquiry } from "@/services/enquiry.service";

export async function POST(request: Request) {
  const csrfErr = verifySameOriginRequest(request);
  if (csrfErr) return csrfErr;

  const ip = extractClientIp(request);
  const rateErr = await enforceRateLimit({
    bucket: "enquiry_submit",
    identifier: ip,
    limit: 5,
    windowSeconds: 600,
    path: "/api/enquiries",
  });
  if (rateErr) return rateErr;

  const parsedBody = await parseBoundedJson(request, 16 * 1024);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = enquiryInputSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please review the highlighted fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const result = await submitCustomerEnquiry(parsed.data);

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.message },
      { status: 503 }
    );
  }

  return NextResponse.json(result, { status: 201 });
}
