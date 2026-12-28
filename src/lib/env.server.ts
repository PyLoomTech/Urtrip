import { z } from "zod";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  ENQUIRY_NOTIFICATION_TO: z.string().email().optional(),
  ENQUIRY_NOTIFICATION_FROM: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function normalizeEmpty(value: string | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error(
      "Security violation: getServerEnv() cannot be called in browser code."
    );
  }

  const parsed = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: normalizeEmpty(
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
    RESEND_API_KEY: normalizeEmpty(process.env.RESEND_API_KEY),
    ENQUIRY_NOTIFICATION_TO: normalizeEmpty(
      process.env.ENQUIRY_NOTIFICATION_TO
    ),
    ENQUIRY_NOTIFICATION_FROM: normalizeEmpty(
      process.env.ENQUIRY_NOTIFICATION_FROM
    ),
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid server environment configuration: ${parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join(", ")}`
    );
  }

  return parsed.data;
}
