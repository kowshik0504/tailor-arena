import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/TopBar";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import {
  Bell, Lock, Globe, CreditCard, ShieldCheck, Loader2, CheckCircle2, AlertCircle,
} from "lucide-react";

export const Route = createFileRoute("/customer/settings")({ component: CustomerSettings });

function CustomerSettings() {
  const { user, setUser, updatePreferences, forgotPassword } = useAuth();

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsReminders, setSmsReminders] = useState(true);
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [city, setCity] = useState("");
  const [language, setLanguage] = useState("English");

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [securityFeedback, setSecurityFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setEmailNotifications(user.preferences?.emailNotifications ?? true);
      setSmsReminders(user.preferences?.smsReminders ?? true);
      setTwoFactorAuth(user.preferences?.twoFactorAuth ?? true);
      setCity(user.location?.city || "");
      setLanguage((user as any).language || "English");
    }
  }, [user]);

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    setFeedback(null);
    try {
      await updatePreferences({
        emailNotifications,
        smsReminders,
        twoFactorAuth,
      });

      const { data } = await api.put("/auth/profile", {
        language,
        location: {
          ...user?.location,
          city,
        },
      });

      if (user) {
        const updatedUser = {
          ...user,
          ...data,
          id: data.id || data._id || user.id,
          preferences: {
            emailNotifications,
            smsReminders,
            twoFactorAuth,
          },
        };
        setUser(updatedUser);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("tailorarena_user", JSON.stringify(updatedUser));
        }
      }

      setFeedback({ type: "success", text: "Preferences saved successfully." });
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to save preferences.",
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleTogglePref = async (
    key: "emailNotifications" | "smsReminders" | "twoFactorAuth",
    val: boolean
  ) => {
    if (key === "emailNotifications") setEmailNotifications(val);
    if (key === "smsReminders") setSmsReminders(val);
    if (key === "twoFactorAuth") setTwoFactorAuth(val);
    setFeedback(null);
    try {
      await updatePreferences({ [key]: val });
      setFeedback({ type: "success", text: "Notification preference updated." });
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not update preference.",
      });
    }
  };

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    setSecurityFeedback(null);
    try {
      await forgotPassword(user.email);
      setSecurityFeedback({
        type: "success",
        text: `Verification code sent to ${user.email}. Use the Forgot Password flow to set a new password.`,
      });
    } catch (err: any) {
      setSecurityFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not send password reset code.",
      });
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <PageShell title="Settings" subtitle="Preferences, security, and notifications.">
      {feedback && (
        <Card
          className={`p-4 border text-xs flex items-center justify-between gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="underline">
            Dismiss
          </button>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 border-gold/60 shadow-luxe">
          <SectionHeader icon={<Bell className="h-4 w-4" />} title="Notifications" />
          <div className="space-y-3 mt-4">
            <Row
              label="Email notifications"
              hint="Booking confirmations, stitching progress & receipts"
              checked={emailNotifications}
              onCheckedChange={(v) => handleTogglePref("emailNotifications", v)}
            />
            <Row
              label="Fitting & trial reminders"
              hint="Reminders ahead of your scheduled appointment"
              checked={smsReminders}
              onCheckedChange={(v) => handleTogglePref("smsReminders", v)}
            />
            <Row
              label="Two-factor authentication"
              hint="Extra OTP verification when signing in from a new device"
              checked={twoFactorAuth}
              onCheckedChange={(v) => handleTogglePref("twoFactorAuth", v)}
            />
          </div>
        </Card>

        <Card className="p-6 border-gold/60 shadow-luxe">
          <SectionHeader icon={<Lock className="h-4 w-4" />} title="Security" />
          <div className="space-y-3 mt-4">
            <p className="text-xs text-mocha/80 leading-relaxed">
              Signed in as <span className="font-semibold text-navy">{user?.email || "—"}</span>.
              To update your password securely, request an email verification code or visit the password reset page.
            </p>
            {securityFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  securityFeedback.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {securityFeedback.text}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                className="rounded-xl bg-gradient-navy text-cream h-10"
                onClick={handleSendResetEmail}
                disabled={sendingReset || !user?.email}
              >
                {sendingReset ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Send Password Reset Code
              </Button>
              <Link to="/forgot-password">
                <Button variant="outline" className="rounded-xl border-navy/20 text-navy h-10">
                  Open Reset Page
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        <Card className="p-6 border-gold/60 shadow-luxe">
          <SectionHeader icon={<Globe className="h-4 w-4" />} title="Location & Language" />
          <div className="space-y-3 mt-4">
            <Field
              label="Default City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Mumbai"
            />
            <Field
              label="Preferred language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="English"
            />
            <Button
              className="rounded-xl bg-gradient-gold text-navy-deep font-semibold h-10 mt-2 shadow-glow"
              onClick={handleSavePreferences}
              disabled={savingPrefs}
            >
              {savingPrefs ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save preferences
            </Button>
          </div>
        </Card>

        <Card className="p-6 border-gold/60 shadow-luxe">
          <SectionHeader icon={<CreditCard className="h-4 w-4" />} title="Payments & Checkout" />
          <div className="mt-4 rounded-2xl p-4 border border-gold/60 bg-gradient-soft flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-navy">Pay Online or Cash on Handover</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Tailor Arena never stores raw card credentials. You can pay per booking online or choose cash at pickup.
              </p>
            </div>
          </div>
          <Link to="/customer/orders">
            <Button variant="outline" className="rounded-xl mt-3 border-navy/20 text-navy">
              View Order Payment History
            </Button>
          </Link>
        </Card>
      </div>
    </PageShell>
  );
}

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-8 w-8 rounded-lg bg-gradient-navy text-cream flex items-center justify-center">{icon}</div>
      <h3 className="font-display text-lg text-navy">{title}</h3>
    </div>
  );
}

function Row({
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/60 border border-gold/40">
      <div>
        <p className="text-sm font-medium text-navy">{label}</p>
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-[0.18em] text-mocha/70">{label}</label>
      <Input {...props} className="mt-1 h-10 rounded-xl bg-white/60 border-gold/60" />
    </div>
  );
}
