"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorMessage,
  Input,
  LinkButton,
} from "@/components/ui";

export function AdminLoginForm({
  supabaseConfigured,
  nextPath,
}: {
  supabaseConfigured: boolean;
  nextPath: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "recover">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setSubmitting(true);

    try {
      if (mode === "recover") {
        const res = await fetch("/api/auth/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          setErrorMessage(data.error || "Unable to process recovery request.");
        } else {
          setInfoMessage(
            data.message ||
              "If an administrator account matches that email, a recovery link has been sent."
          );
        }
        return;
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMessage(data.error || "Invalid email or password.");
        return;
      }

      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Authentication service unavailable.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <Badge variant="forest" className="w-fit">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Authorized Administrators Only</span>
        </Badge>
        <CardTitle className="mt-3">
          {mode === "login" ? "UrTrip Admin Sign In" : "Administrator Recovery"}
        </CardTitle>
        <CardDescription>
          {mode === "login"
            ? "Sign in with your provisioned UrTrip staff credentials. Public registration is disabled."
            : "Enter your administrator email to receive a password reset link."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {!supabaseConfigured ? (
          <ErrorMessage
            title="Supabase Auth Pending Configuration"
            description="Configure Supabase credentials in .env.local and provision a SUPER_ADMIN profile to enable sign-in."
          />
        ) : null}

        {errorMessage ? (
          <ErrorMessage title="Sign-in Notice" description={errorMessage} />
        ) : null}

        {infoMessage ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900"
          >
            {infoMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Admin Email"
            type="email"
            required
            autoComplete="email"
            placeholder="admin@urtrip.example"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {mode === "login" ? (
            <Input
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full"
          >
            {mode === "login" ? "Sign In to Admin CMS" : "Send Recovery Link"}
          </Button>
        </form>

        <div className="flex items-center justify-between pt-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "recover" : "login");
              setErrorMessage(null);
              setInfoMessage(null);
            }}
            className="cursor-pointer font-semibold text-forest hover:underline"
          >
            {mode === "login" ? "Forgot password?" : "Back to Sign In"}
          </button>
          <LinkButton href="/en" variant="ghost" size="sm">
            Public Website
          </LinkButton>
        </div>
      </CardContent>
    </Card>
  );
}
