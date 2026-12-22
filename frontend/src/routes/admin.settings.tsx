import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  Percent,
  ShieldCheck,
  Bell,
  Palette,
  Settings2,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import api from "@/lib/api";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
});

interface SettingsState {
  platformName: string;
  tagline: string;
  commissionRate: number;
  registrationFee: number;
  supportEmail: string;
  supportPhone: string;
  maintenanceMode: boolean;
  autoApproveVerified: boolean;
  freemiumTailorDays: number;
  freemiumCustomerDays: number;
  bookingServiceCharge: number;
  premiumBookingAddon: number;
  payoutCycleDays: number;
  requireGovtId: boolean;
  requireShopPhoto: boolean;
  requireMachinePhoto: boolean;
  autoFlagChargebacks: boolean;
  mandatoryCustomerOtp: boolean;
  notifications: {
    newTailors: boolean;
    newCustomers: boolean;
    verifications: boolean;
    paymentFailures: boolean;
    suspiciousActivity: boolean;
    changeRequests: boolean;
  };
}

const DEFAULT_SETTINGS: SettingsState = {
  platformName: "Tailor Arena",
  tagline: "Precision · Style · Stitching",
  commissionRate: 7,
  registrationFee: 199,
  supportEmail: "hello@tailorarena.in",
  supportPhone: "+91 98200 00000",
  maintenanceMode: false,
  autoApproveVerified: false,
  freemiumTailorDays: 14,
  freemiumCustomerDays: 7,
  bookingServiceCharge: 5,
  premiumBookingAddon: 49,
  payoutCycleDays: 7,
  requireGovtId: true,
  requireShopPhoto: true,
  requireMachinePhoto: true,
  autoFlagChargebacks: true,
  mandatoryCustomerOtp: true,
  notifications: {
    newTailors: true,
    newCustomers: false,
    verifications: true,
    paymentFailures: true,
    suspiciousActivity: true,
    changeRequests: true,
  },
};

function mergeSettings(raw: any): SettingsState {
  if (!raw || typeof raw !== "object") return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    notifications: {
      ...DEFAULT_SETTINGS.notifications,
      ...(raw.notifications || {}),
    },
  };
}

function AdminSettings() {
  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [savedSnapshot, setSavedSnapshot] =
    useState<SettingsState>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/settings");
      const merged = mergeSettings(res.data?.settings ?? res.data);
      setSettings(merged);
      setSavedSnapshot(merged);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to load platform settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.put("/admin/settings", settings);
      const merged = mergeSettings(res.data?.settings ?? res.data ?? settings);
      setSettings(merged);
      setSavedSnapshot(merged);
      setFeedback({
        type: "success",
        text: "Platform settings saved successfully.",
      });
    } catch (err: any) {
      console.error(err);
      setFeedback({
        type: "error",
        text:
          err?.response?.data?.message || "Failed to save platform settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(savedSnapshot);
    setFeedback(null);
  };

  const updateNum = (key: keyof SettingsState, val: string) => {
    const parsed = Number(val);
    setSettings((prev) => ({
      ...prev,
      [key]: Number.isFinite(parsed) ? parsed : 0,
    }));
  };

  const updateNotif = (
    key: keyof SettingsState["notifications"],
    checked: boolean
  ) => {
    setSettings((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [key]: checked },
    }));
  };

  if (loading) {
    return (
      <PageShell
        title="Platform Settings"
        subtitle="Configure freemium, plans, fees, and platform-wide rules."
      >
        <Card className="p-10 border-gold/60 shadow-luxe flex items-center justify-center gap-3 text-mocha text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-navy" />
          Loading platform settings...
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Platform Settings"
      subtitle="Configure freemium, fees, verification rules, and platform-wide branding."
    >
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchSettings}
            className="border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full"
          >
            Retry
          </Button>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 p-4 rounded-2xl border text-sm ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <Section
          icon={<Clock />}
          title="Freemium & Automation"
          subtitle="Trial windows and operational toggles."
        >
          <NumberRow
            label="Tailor freemium (days)"
            value={settings.freemiumTailorDays}
            onChange={(v) => updateNum("freemiumTailorDays", v)}
          />
          <NumberRow
            label="Customer freemium (days)"
            value={settings.freemiumCustomerDays}
            onChange={(v) => updateNum("freemiumCustomerDays", v)}
          />
          <Toggle
            label="Auto-approve Aadhaar verified tailors"
            checked={settings.autoApproveVerified}
            onCheckedChange={(c) =>
              setSettings((p) => ({ ...p, autoApproveVerified: c }))
            }
          />
          <Toggle
            label="Platform maintenance mode"
            checked={settings.maintenanceMode}
            onCheckedChange={(c) =>
              setSettings((p) => ({ ...p, maintenanceMode: c }))
            }
          />
        </Section>

        <Section
          icon={<Percent />}
          title="Platform fees"
          subtitle="Take rate, activation fee, and payouts."
        >
          <NumberRow
            label="Platform commission rate (%)"
            value={settings.commissionRate}
            onChange={(v) => updateNum("commissionRate", v)}
          />
          <NumberRow
            label="Booking service charge (%)"
            value={settings.bookingServiceCharge}
            onChange={(v) => updateNum("bookingServiceCharge", v)}
          />
          <NumberRow
            label="Premium booking add-on (₹)"
            value={settings.premiumBookingAddon}
            onChange={(v) => updateNum("premiumBookingAddon", v)}
          />
          <NumberRow
            label="Tailor activation fee (₹)"
            value={settings.registrationFee}
            onChange={(v) => updateNum("registrationFee", v)}
          />
          <NumberRow
            label="Payout cycle (days)"
            value={settings.payoutCycleDays}
            onChange={(v) => updateNum("payoutCycleDays", v)}
          />
        </Section>

        <Section
          icon={<ShieldCheck />}
          title="Verification rules"
          subtitle="Required proofs and auto-flag triggers."
        >
          <Toggle
            label="Require government ID for tailors"
            checked={settings.requireGovtId}
            onCheckedChange={(c) =>
              setSettings((p) => ({ ...p, requireGovtId: c }))
            }
          />
          <Toggle
            label="Require shop photo for shop-type tailors"
            checked={settings.requireShopPhoto}
            onCheckedChange={(c) =>
              setSettings((p) => ({ ...p, requireShopPhoto: c }))
            }
          />
          <Toggle
            label="Require machine photo"
            checked={settings.requireMachinePhoto}
            onCheckedChange={(c) =>
              setSettings((p) => ({ ...p, requireMachinePhoto: c }))
            }
          />
          <Toggle
            label="Auto-flag accounts with > 3 chargebacks"
            checked={settings.autoFlagChargebacks}
            onCheckedChange={(c) =>
              setSettings((p) => ({ ...p, autoFlagChargebacks: c }))
            }
          />
          <Toggle
            label="Mandatory contact OTP for customers"
            checked={settings.mandatoryCustomerOtp}
            onCheckedChange={(c) =>
              setSettings((p) => ({ ...p, mandatoryCustomerOtp: c }))
            }
          />
        </Section>

        <Section
          icon={<Bell />}
          title="Notification preferences"
          subtitle="What lands in the admin inbox."
        >
          <Toggle
            label="New tailor registrations"
            checked={settings.notifications.newTailors}
            onCheckedChange={(c) => updateNotif("newTailors", c)}
          />
          <Toggle
            label="New customer registrations"
            checked={settings.notifications.newCustomers}
            onCheckedChange={(c) => updateNotif("newCustomers", c)}
          />
          <Toggle
            label="Verification requests"
            checked={settings.notifications.verifications}
            onCheckedChange={(c) => updateNotif("verifications", c)}
          />
          <Toggle
            label="Payment failures"
            checked={settings.notifications.paymentFailures}
            onCheckedChange={(c) => updateNotif("paymentFailures", c)}
          />
          <Toggle
            label="Suspicious activity"
            checked={settings.notifications.suspiciousActivity}
            onCheckedChange={(c) => updateNotif("suspiciousActivity", c)}
          />
          <Toggle
            label="Change requests"
            checked={settings.notifications.changeRequests}
            onCheckedChange={(c) => updateNotif("changeRequests", c)}
          />
        </Section>

        <Section
          icon={<Palette />}
          title="Branding"
          subtitle="Public-facing identity."
        >
          <TextRow
            label="Platform name"
            value={settings.platformName}
            onChange={(v) =>
              setSettings((p) => ({ ...p, platformName: v }))
            }
          />
          <TextRow
            label="Tagline"
            value={settings.tagline}
            onChange={(v) => setSettings((p) => ({ ...p, tagline: v }))}
          />
          <TextRow
            label="Support email"
            value={settings.supportEmail}
            onChange={(v) =>
              setSettings((p) => ({ ...p, supportEmail: v }))
            }
          />
          <TextRow
            label="Support phone"
            value={settings.supportPhone}
            onChange={(v) =>
              setSettings((p) => ({ ...p, supportPhone: v }))
            }
          />
        </Section>

        <Card className="p-6 border-gold/60 shadow-luxe bg-gradient-soft flex flex-col justify-between">
          <div>
            <div className="flex items-start gap-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-gradient-gold text-navy-deep flex items-center justify-center">
                <Settings2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-xl text-navy">
                  Configuration Summary
                </h3>
                <p className="text-xs text-muted-foreground">
                  Persisted in MongoDB PlatformSetting singleton
                </p>
              </div>
            </div>
            <div className="space-y-2 text-xs text-mocha">
              <p>
                Active platform:{" "}
                <strong className="text-navy">{settings.platformName}</strong>
              </p>
              <p>
                Commission rate:{" "}
                <strong className="text-navy">{settings.commissionRate}%</strong>{" "}
                · Registration fee:{" "}
                <strong className="text-navy">
                  ₹{settings.registrationFee}
                </strong>
              </p>
              <p>
                Maintenance mode:{" "}
                <strong className="text-navy">
                  {settings.maintenanceMode ? "Enabled" : "Disabled"}
                </strong>
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button
              variant="ghost"
              onClick={handleReset}
              disabled={saving}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="rounded-full bg-gradient-navy text-cream shadow-navy"
            >
              {saving ? "Saving..." : "Save platform settings"}
            </Button>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}

function Section({ icon, title, subtitle, children }: any) {
  return (
    <Card className="p-6 border-gold/60 shadow-luxe">
      <div className="flex items-start gap-3 mb-5">
        <div className="h-10 w-10 rounded-xl bg-gradient-navy text-cream flex items-center justify-center">
          {icon}
        </div>
        <div>
          <h3 className="font-display text-xl text-navy">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <Badge className="ml-auto rounded-full bg-gold/15 text-navy-deep border border-gold/40 text-[10px]">
          Persisted
        </Badge>
      </div>
      <div className="space-y-3">{children}</div>
    </Card>
  );
}

function NumberRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_140px] items-center gap-3">
      <p className="text-sm text-navy">{label}</p>
      <Input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-lg bg-cream border-gold/60 text-right"
      />
    </div>
  );
}

function TextRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_180px] items-center gap-3">
      <p className="text-sm text-navy">{label}</p>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-lg bg-cream border-gold/60 text-right"
      />
    </div>
  );
}

function Toggle({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <p className="text-sm text-navy">{label}</p>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
