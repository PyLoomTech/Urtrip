"use client";

import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorMessage,
  Input,
  Textarea,
} from "@/components/ui";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { pickLocalized } from "@/lib/i18n/config";
import { enquiryInputSchema } from "@/lib/validation/schemas";
import type { Destination, SiteSettings, TourPackage } from "@/types/database";
import { z } from "zod";

type EnquiryFormValues = z.input<typeof enquiryInputSchema>;

interface EnquiryFormProps {
  destinations: Destination[];
  packages: TourPackage[];
  settings: SiteSettings;
  defaultDestination?: string;
  defaultPackageSlug?: string;
  defaultTravellingFrom?: string;
}

export function EnquiryForm({
  destinations,
  packages,
  settings,
  defaultDestination = "",
  defaultPackageSlug = "",
  defaultTravellingFrom = "",
}: EnquiryFormProps) {
  const { locale, dict } = useLocale();
  const startedTracked = useRef(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<{
    message: string;
    emailStatus: "sent" | "failed" | "skipped";
  } | null>(null);

  const matchedPackage = defaultPackageSlug
    ? packages.find((p) => p.slug === defaultPackageSlug)
    : undefined;
  const initialDestination =
    defaultDestination ||
    (matchedPackage
      ? pickLocalized(
          matchedPackage as unknown as Record<string, unknown>,
          "title",
          locale
        )
      : "");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquiryInputSchema),
    defaultValues: {
      fullName: "",
      whatsappNumber: "+91 ",
      travellingFrom: defaultTravellingFrom,
      preferredDestination: initialDestination,
      travelDate: "",
      numberOfTravellers: 2,
      estimatedBudgetInr: "",
      additionalRequirements: "",
      packageSlug: defaultPackageSlug || null,
      locale,
      sourcePage: `/${locale}/contact`,
      website: "",
    },
  });

  const whatsappDigits = settings.whatsapp_number.replace(/\D/g, "");
  const whatsappPrefill = pickLocalized(
    settings as unknown as Record<string, unknown>,
    "whatsapp_prefill",
    locale
  );
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappPrefill)}`
    : null;

  const destinationSuggestions = [
    ...destinations.map((d) =>
      pickLocalized(d as unknown as Record<string, unknown>, "name", locale)
    ),
    ...packages.map((p) =>
      pickLocalized(p as unknown as Record<string, unknown>, "title", locale)
    ),
  ];

  const onSubmit = async (values: EnquiryFormValues) => {
    setServerError(null);
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, locale }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        emailStatus?: "sent" | "failed" | "skipped";
      };

      if (!response.ok || !data.ok) {
        setServerError(data.error || dict.common.errorFallback);
        return;
      }

      setSubmissionResult({
        message: data.message || dict.contact.successTitle,
        emailStatus: data.emailStatus ?? "skipped",
      });
      trackAnalyticsEvent("enquiry_submit", {
        locale,
        destination: values.preferredDestination,
        travellers: Number(values.numberOfTravellers) || 1,
        has_budget: Boolean(values.estimatedBudgetInr),
      });
      reset();
    } catch {
      setServerError(dict.common.errorFallback);
    }
  };

  if (submissionResult) {
    return (
      <Card className="border-emerald-200 bg-emerald-50/40">
        <CardContent className="space-y-4 py-8 text-center">
          <CheckCircle2
            className="mx-auto h-10 w-10 text-emerald-700"
            aria-hidden="true"
          />
          <h3 className="text-xl font-bold text-forest">
            {dict.contact.successTitle}
          </h3>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-ink-muted">
            {submissionResult.message}
          </p>
          {submissionResult.emailStatus !== "sent" ? (
            <p className="mx-auto max-w-lg rounded-lg border border-gold/50 bg-gold-soft px-4 py-2.5 text-xs text-forest-dark">
              {dict.contact.successSavedEmailWarning}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setSubmissionResult(null)}
            >
              {dict.contact.submitAnother}
            </Button>
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark"
              >
                <MessageCircle className="h-4 w-4 text-gold" aria-hidden="true" />
                <span>{dict.contact.whatsappAction}</span>
              </a>
            ) : null}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{dict.contact.formTitle}</CardTitle>
        <CardDescription>{dict.contact.formSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        {serverError ? (
          <div className="mb-5">
            <ErrorMessage
              title={dict.common.errorTitle}
              description={serverError}
            />
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          onFocus={() => {
            if (!startedTracked.current) {
              startedTracked.current = true;
              trackAnalyticsEvent("contact_form_start", {
                locale,
                source: defaultPackageSlug || "contact_page",
              });
            }
          }}
          className="space-y-4"
          noValidate
        >
          {/* Honeypot field hidden from legitimate users */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
            {...register("website")}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={dict.contact.fullNameLabel}
              placeholder={dict.contact.fullNamePlaceholder}
              required
              error={errors.fullName?.message}
              {...register("fullName")}
            />
            <Input
              label={dict.contact.whatsappInputLabel}
              placeholder={dict.contact.whatsappInputPlaceholder}
              required
              error={errors.whatsappNumber?.message}
              {...register("whatsappNumber")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={dict.contact.travellingFromLabel}
              placeholder={dict.contact.travellingFromPlaceholder}
              required
              error={errors.travellingFrom?.message}
              {...register("travellingFrom")}
            />
            <div>
              <Input
                label={dict.contact.destinationLabel}
                placeholder={dict.contact.destinationPlaceholder}
                list="urtrip-destination-suggestions"
                required
                error={errors.preferredDestination?.message}
                {...register("preferredDestination")}
              />
              <datalist id="urtrip-destination-suggestions">
                {destinationSuggestions.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label={dict.contact.travelDateLabel}
              type="date"
              error={errors.travelDate?.message}
              {...register("travelDate")}
            />
            <Input
              label={dict.contact.travellersLabel}
              type="number"
              min={1}
              max={200}
              required
              error={errors.numberOfTravellers?.message}
              {...register("numberOfTravellers")}
            />
            <Input
              label={dict.contact.budgetLabel}
              type="number"
              min={1000}
              placeholder={dict.contact.budgetPlaceholder}
              error={errors.estimatedBudgetInr?.message}
              {...register("estimatedBudgetInr")}
            />
          </div>

          <Textarea
            label={dict.contact.requirementsLabel}
            placeholder={dict.contact.requirementsPlaceholder}
            rows={4}
            error={errors.additionalRequirements?.message}
            {...register("additionalRequirements")}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isSubmitting}
            className="w-full sm:w-auto"
          >
            {isSubmitting
              ? dict.contact.submittingButton
              : dict.contact.submitButton}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
