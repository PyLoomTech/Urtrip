"use client";

import { useCallback, useEffect, useState } from "react";
import { Shield, UserPlus } from "lucide-react";
import {
  AdminToastBanner,
  MediaUploadField,
} from "@/components/admin/AdminUiHelpers";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  LoadingIndicator,
  SectionHeading,
  Select,
  Textarea,
} from "@/components/ui";
import type {
  AdminProfile,
  AdminRole,
  AuditLogRecord,
  SiteSettings,
} from "@/types/database";

export function SettingsManager({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newAdmin, setNewAdmin] = useState({
    email: "",
    full_name: "",
    role: "CONTENT_MANAGER" as AdminRole,
    password: "",
  });

  const loadData = useCallback(async () => {
    try {
      const settingsRes = await fetch("/api/admin/settings");
      const settingsJson = (await settingsRes.json()) as {
        ok?: boolean;
        data?: SiteSettings;
        error?: string;
      };
      if (settingsRes.ok && settingsJson.data) {
        setSettings(settingsJson.data);
      } else {
        setErrorMsg(settingsJson.error || "Unable to load site settings.");
      }

      if (isSuperAdmin) {
        const usersRes = await fetch("/api/admin/users");
        const usersJson = (await usersRes.json()) as {
          ok?: boolean;
          profiles?: AdminProfile[];
          auditLogs?: AuditLogRecord[];
        };
        if (usersRes.ok && usersJson.ok) {
          setProfiles(usersJson.profiles ?? []);
          setAuditLogs(usersJson.auditLogs ?? []);
        }
      }
    } catch {
      setErrorMsg("Network error loading settings.");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/settings").then((r) =>
        r.json().then((j) => ({ ok: r.ok, j }))
      ),
      isSuperAdmin
        ? fetch("/api/admin/users").then((r) =>
            r.json().then((j) => ({ ok: r.ok, j }))
          )
        : Promise.resolve(null),
    ])
      .then(([settingsRes, usersRes]) => {
        if (!active) return;
        if (settingsRes.ok && settingsRes.j.data) {
          setSettings(settingsRes.j.data);
        } else {
          setErrorMsg(settingsRes.j.error || "Unable to load site settings.");
        }
        if (usersRes && usersRes.ok && usersRes.j.ok) {
          setProfiles(usersRes.j.profiles ?? []);
          setAuditLogs(usersRes.j.auditLogs ?? []);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Network error loading settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isSuperAdmin]);

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    setSaving(false);

    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Failed to update settings.");
    } else {
      setSuccessMsg("Site settings updated and synced publicly.");
    }
  };

  const handleProvisionAdmin = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAdmin),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    setSaving(false);

    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Failed to provision admin user.");
    } else {
      setSuccessMsg(`Provisioned ${newAdmin.role} account for ${newAdmin.email}.`);
      setNewAdmin({
        email: "",
        full_name: "",
        role: "CONTENT_MANAGER",
        password: "",
      });
      await loadData();
    }
  };

  const handleUpdateAdmin = async (
    userId: string,
    role: AdminRole,
    isActive: boolean
  ) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, role, is_active: isActive }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Failed to update admin role.");
    } else {
      setSuccessMsg("Administrator permissions updated.");
      await loadData();
    }
  };

  if (loading) {
    return <LoadingIndicator message="Loading settings..." />;
  }

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="CMS Module"
        title="Website Settings & Administration"
        subtitle="Manage official contact details, social links, footer text, and (for Super Admins) staff roles & audit logs."
      />

      <AdminToastBanner
        success={successMsg}
        error={errorMsg}
        onClear={() => {
          setSuccessMsg(null);
          setErrorMsg(null);
        }}
      />

      {settings ? (
        <Card>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-5">
              <h2 className="text-lg font-bold text-forest">
                Contact, Social & Footer Details
              </h2>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Brand Name"
                  required
                  value={settings.brand_name}
                  onChange={(e) =>
                    setSettings({ ...settings, brand_name: e.target.value })
                  }
                />
                <Input
                  label="Tagline (EN)"
                  required
                  value={settings.tagline_en}
                  onChange={(e) =>
                    setSettings({ ...settings, tagline_en: e.target.value })
                  }
                />
                <Input
                  label="Tagline (HI)"
                  required
                  value={settings.tagline_hi}
                  onChange={(e) =>
                    setSettings({ ...settings, tagline_hi: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Contact Phone"
                  required
                  value={settings.contact_phone}
                  onChange={(e) =>
                    setSettings({ ...settings, contact_phone: e.target.value })
                  }
                />
                <Input
                  label="WhatsApp Number (digits)"
                  required
                  value={settings.whatsapp_number}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsapp_number: e.target.value })
                  }
                />
                <Input
                  label="Contact Email"
                  type="email"
                  required
                  value={settings.contact_email}
                  onChange={(e) =>
                    setSettings({ ...settings, contact_email: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Office Address (EN)"
                  required
                  value={settings.office_address_en}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      office_address_en: e.target.value,
                    })
                  }
                />
                <Input
                  label="Office Address (HI)"
                  required
                  value={settings.office_address_hi}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      office_address_hi: e.target.value,
                    })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Business Hours (EN)"
                  required
                  value={settings.business_hours_en}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      business_hours_en: e.target.value,
                    })
                  }
                />
                <Input
                  label="Business Hours (HI)"
                  required
                  value={settings.business_hours_hi}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      business_hours_hi: e.target.value,
                    })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Facebook URL"
                  value={settings.facebook_url ?? ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      facebook_url: e.target.value || null,
                    })
                  }
                />
                <Input
                  label="Instagram URL"
                  value={settings.instagram_url ?? ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      instagram_url: e.target.value || null,
                    })
                  }
                />
                <Input
                  label="YouTube URL"
                  value={settings.youtube_url ?? ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      youtube_url: e.target.value || null,
                    })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Textarea
                  label="Footer Description (EN)"
                  rows={2}
                  required
                  value={settings.footer_note_en}
                  onChange={(e) =>
                    setSettings({ ...settings, footer_note_en: e.target.value })
                  }
                />
                <Textarea
                  label="Footer Description (HI)"
                  rows={2}
                  required
                  value={settings.footer_note_hi}
                  onChange={(e) =>
                    setSettings({ ...settings, footer_note_hi: e.target.value })
                  }
                />
              </div>

              <MediaUploadField
                label="Official Brand Logo URL (Optional)"
                folder="branding"
                value={settings.logo_url ?? ""}
                onChange={(url) =>
                  setSettings({ ...settings, logo_url: url || null })
                }
              />

              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.is_temporary_branding}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      is_temporary_branding: e.target.checked,
                    })
                  }
                />
                <span>Display temporary branding notice in footer</span>
              </label>

              <div>
                <Button type="submit" variant="primary" loading={saving}>
                  Save Site Settings
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* SUPER_ADMIN ONLY: Staff Provisioning & Audit Logs */}
      {isSuperAdmin ? (
        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-forest" />
                <h2 className="text-lg font-bold text-forest">
                  Administrator Accounts & Role Permissions (SUPER_ADMIN Only)
                </h2>
              </div>

              <form
                onSubmit={handleProvisionAdmin}
                className="grid gap-4 rounded-xl border border-border bg-surface-subtle p-4 md:grid-cols-12 md:items-end"
              >
                <div className="md:col-span-3">
                  <Input
                    label="Staff Full Name"
                    required
                    value={newAdmin.full_name}
                    onChange={(e) =>
                      setNewAdmin({ ...newAdmin, full_name: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-3">
                  <Input
                    label="Staff Email"
                    type="email"
                    required
                    value={newAdmin.email}
                    onChange={(e) =>
                      setNewAdmin({ ...newAdmin, email: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <Select
                    label="Role"
                    value={newAdmin.role}
                    onChange={(e) =>
                      setNewAdmin({
                        ...newAdmin,
                        role: e.target.value as AdminRole,
                      })
                    }
                    options={[
                      { value: "CONTENT_MANAGER", label: "CONTENT_MANAGER" },
                      { value: "ENQUIRY_MANAGER", label: "ENQUIRY_MANAGER" },
                      { value: "SUPER_ADMIN", label: "SUPER_ADMIN" },
                    ]}
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="Initial Password"
                    type="password"
                    required
                    minLength={10}
                    value={newAdmin.password}
                    onChange={(e) =>
                      setNewAdmin({ ...newAdmin, password: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={saving}
                    className="w-full"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Provision</span>
                  </Button>
                </div>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-ink-muted">
                      <th className="py-2.5 pr-4">Staff Member</th>
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5 pr-4">Active</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {profiles.map((p) => (
                      <tr key={p.user_id}>
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-ink">
                            {p.full_name}
                          </div>
                          <div className="text-xs text-ink-muted">{p.email}</div>
                        </td>
                        <td className="py-3 pr-4">
                          <Select
                            aria-label={`Role for ${p.email}`}
                            value={p.role}
                            onChange={(e) =>
                              handleUpdateAdmin(
                                p.user_id,
                                e.target.value as AdminRole,
                                p.is_active
                              )
                            }
                            options={[
                              { value: "SUPER_ADMIN", label: "SUPER_ADMIN" },
                              {
                                value: "CONTENT_MANAGER",
                                label: "CONTENT_MANAGER",
                              },
                              {
                                value: "ENQUIRY_MANAGER",
                                label: "ENQUIRY_MANAGER",
                              },
                            ]}
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={p.is_active ? "success" : "danger"}>
                            {p.is_active ? "Active" : "Disabled"}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleUpdateAdmin(
                                p.user_id,
                                p.role,
                                !p.is_active
                              )
                            }
                          >
                            {p.is_active ? "Disable" : "Enable"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-lg font-bold text-forest">
                Security Audit Log (Recent 40 Events)
              </h2>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-ink-muted">No audit events logged yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border uppercase text-ink-muted">
                        <th className="py-2 pr-4">Time</th>
                        <th className="py-2 pr-4">Actor</th>
                        <th className="py-2 pr-4">Action</th>
                        <th className="py-2">Summary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-2 pr-4 text-ink-muted">
                            {log.created_at.slice(0, 19).replace("T", " ")}
                          </td>
                          <td className="py-2 pr-4 font-medium text-ink">
                            {log.actor_email} ({log.actor_role})
                          </td>
                          <td className="py-2 pr-4">
                            <Badge variant="neutral">{log.action}</Badge>
                          </td>
                          <td className="py-2 text-ink-muted">{log.summary}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
