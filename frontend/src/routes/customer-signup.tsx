import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AuthShell } from "@/components/AuthShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  User, Mail, Lock, MapPin, Building2, Map, Navigation, Phone, Ruler,
  ArrowLeft, ArrowRight, Check, Sparkles, ShieldCheck, Loader2, AlertCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";

export const Route = createFileRoute("/customer-signup")({ component: CustomerSignup });

const STEPS = ["Account", "Contact", "Preferences", "Review", "Done"];

function CustomerSignup() {
  const { user, setUser, sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [otpPhase, setOtpPhase] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [data, setData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    saveMeasurements: true,
  });

  useEffect(() => {
    if (user) {
      setData((prev) => ({
        ...prev,
        name: prev.name || user.name || "",
        email: prev.email || user.email || "",
        phone: prev.phone || user.phone || "",
        address: prev.address || user.location?.street || "",
        city: prev.city || user.location?.city || "",
        pincode: prev.pincode || user.location?.pincode || "",
      }));
    }
  }, [user]);

  const isAuthenticated = Boolean(user);

  const handleNext = () => {
    setError("");
    if (step === 1) {
      if (!data.name.trim()) {
        setError("Please enter your full name.");
        return;
      }
      if (!isAuthenticated) {
        if (!data.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
          setError("Please enter a valid email address.");
          return;
        }
        if (data.password.length < 6) {
          setError("Password must be at least 6 characters.");
          return;
        }
        if (data.password !== data.confirmPassword) {
          setError("Passwords do not match.");
          return;
        }
      }
    }
    if (step === 2) {
      if (!data.address.trim() || !data.city.trim() || !data.pincode.trim()) {
        setError("Please fill in your address, city, and pincode.");
        return;
      }
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const back = () => {
    setError("");
    setOtpPhase(false);
    setStep((s) => Math.max(1, s - 1));
  };

  const saveProfileAndFinish = async () => {
    const profilePayload: Record<string, any> = { name: data.name.trim() };
    if (data.phone.trim()) profilePayload.phone = data.phone.trim();

    try {
      const profileRes = await api.put("/auth/profile", profilePayload);
      await api.post("/auth/location", {
        street: data.address.trim(),
        area: data.state.trim(),
        city: data.city.trim(),
        pincode: data.pincode.trim(),
      });
      if (profileRes.data && typeof window !== "undefined") {
        const updatedUser = {
          ...profileRes.data,
          id: profileRes.data._id || profileRes.data.id,
          location: {
            street: data.address.trim(),
            area: data.state.trim(),
            city: data.city.trim(),
            pincode: data.pincode.trim(),
          },
        };
        sessionStorage.setItem("tailorarena_user", JSON.stringify(updatedUser));
        if (updatedUser.token) {
          sessionStorage.setItem("tailorarena_token", updatedUser.token);
        }
        setUser(updatedUser);
      }
    } catch (err: any) {
      throw new Error(err?.response?.data?.message || "Failed to save profile details.");
    }
  };

  const handleSubmitReview = async () => {
    setError("");
    setLoading(true);
    try {
      if (!isAuthenticated) {
        await sendOtp(data.name.trim(), data.email.trim(), data.password, "customer");
        setOtpPhase(true);
      } else {
        await saveProfileAndFinish();
        setStep(5);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "Unable to continue. Please check your details.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpAndComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (otp.trim().length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }
    setLoading(true);
    try {
      await verifyOtp(data.email.trim(), otp.trim());
      await saveProfileAndFinish();
      setOtpPhase(false);
      setStep(5);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  const finish = () => navigate({ to: "/customer" as any });

  return (
    <AuthShell
      title={step === 5 ? "Welcome to Tailor Arena" : "Create your customer profile"}
      subtitle={
        step === 5
          ? "Your bespoke wardrobe journey begins."
          : otpPhase
            ? `Enter the 6-digit OTP sent to ${data.email}`
            : `Step ${step} of 4 — ${STEPS[step - 1]} details`
      }
      footer={
        step < 5 ? (
          <span>
            Already have an account?{" "}
            <Link to="/login" className="text-gold hover:underline font-medium">
              Sign in
            </Link>
          </span>
        ) : undefined
      }
    >
      <Progress step={step} />

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {step === 1 && (
        <AccountStep
          data={data}
          setData={setData}
          isAuthenticated={isAuthenticated}
          onNext={handleNext}
        />
      )}
      {step === 2 && <Contact data={data} setData={setData} onBack={back} onNext={handleNext} />}
      {step === 3 && <Measurements data={data} setData={setData} onBack={back} onNext={handleNext} />}
      {step === 4 && !otpPhase && (
        <Review
          data={data}
          isAuthenticated={isAuthenticated}
          loading={loading}
          onBack={back}
          onNext={handleSubmitReview}
        />
      )}
      {step === 4 && otpPhase && (
        <form onSubmit={handleVerifyOtpAndComplete} className="space-y-5">
          <h2 className="font-display text-xl text-cream">Verify your email</h2>
          <p className="text-xs text-cream/70">
            We sent a 6-digit code to <span className="text-gold">{data.email}</span>.
          </p>
          <Input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className="h-14 text-center text-2xl font-display tracking-[0.45em] bg-cream text-navy rounded-xl"
          />
          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOtpPhase(false)}
              className="text-cream/70 hover:text-cream hover:bg-white/10 rounded-xl gap-1"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={handleSubmitReview}
                className="h-11 rounded-xl border-gold/40 text-gold hover:bg-gold/10"
              >
                Resend OTP
              </Button>
              <Button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="h-11 px-6 rounded-xl bg-gradient-gold text-navy-deep font-semibold shadow-glow gap-2"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify & Create"}
              </Button>
            </div>
          </div>
        </form>
      )}
      {step === 5 && <Done onFinish={finish} />}
    </AuthShell>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-2 mb-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full transition-all ${i <= Math.min(step, 4) ? "bg-gradient-gold shadow-glow w-full" : "w-0"}`}
          />
        </div>
      ))}
    </div>
  );
}

function AccountStep({ data, setData, isAuthenticated, onNext }: any) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
      className="space-y-4"
    >
      <h2 className="font-display text-xl text-cream">Account & personal details</h2>
      <Floating
        icon={<User className="h-4 w-4" />}
        label="Full name"
        value={data.name}
        onChange={(v) => setData({ ...data, name: v })}
      />
      <Floating
        icon={<Mail className="h-4 w-4" />}
        label="Email address"
        type="email"
        value={data.email}
        disabled={isAuthenticated}
        onChange={(v) => setData({ ...data, email: v })}
      />
      {!isAuthenticated && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Floating
            icon={<Lock className="h-4 w-4" />}
            label="Password"
            type="password"
            value={data.password}
            onChange={(v) => setData({ ...data, password: v })}
          />
          <Floating
            icon={<Lock className="h-4 w-4" />}
            label="Confirm password"
            type="password"
            value={data.confirmPassword}
            onChange={(v) => setData({ ...data, confirmPassword: v })}
          />
        </div>
      )}
      <Floating
        icon={<Phone className="h-4 w-4" />}
        label="Phone number (optional)"
        type="tel"
        value={data.phone}
        onChange={(v) => setData({ ...data, phone: v })}
      />
      <NavRow onNext={onNext} submitNext />
    </form>
  );
}

function Contact({ data, setData, onBack, onNext }: any) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
      className="space-y-4"
    >
      <h2 className="font-display text-xl text-cream">Delivery & fitting address</h2>
      <Floating
        icon={<Building2 className="h-4 w-4" />}
        label="Address line"
        value={data.address}
        onChange={(v) => setData({ ...data, address: v })}
      />
      <div className="grid grid-cols-2 gap-3">
        <Floating
          icon={<Map className="h-4 w-4" />}
          label="City"
          value={data.city}
          onChange={(v) => setData({ ...data, city: v })}
        />
        <Floating
          icon={<Navigation className="h-4 w-4" />}
          label="Area / State"
          value={data.state}
          onChange={(v) => setData({ ...data, state: v })}
        />
      </div>
      <Floating
        icon={<MapPin className="h-4 w-4" />}
        label="Pincode"
        value={data.pincode}
        onChange={(v) => setData({ ...data, pincode: v })}
      />
      <NavRow onBack={onBack} onNext={onNext} submitNext />
    </form>
  );
}

function Measurements({ data, setData, onBack, onNext }: any) {
  return (
    <div className="space-y-5">
      <h2 className="font-display text-xl text-cream">Measurement preferences</h2>

      <button
        type="button"
        onClick={() => setData({ ...data, saveMeasurements: !data.saveMeasurements })}
        className={`w-full text-left p-4 rounded-2xl border transition flex items-start gap-3 ${
          data.saveMeasurements ? "border-gold bg-gold/10 shadow-glow" : "border-white/15 bg-white/5"
        }`}
      >
        <div
          className={`h-10 w-10 rounded-xl flex items-center justify-center ${
            data.saveMeasurements ? "bg-gradient-gold text-navy-deep" : "bg-white/10 text-cream"
          }`}
        >
          <Ruler className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-cream font-medium">Save measurements to my profile</p>
          <p className="text-xs text-cream/70 mt-0.5">Auto-fill future orders — add exact sizes anytime from your dashboard.</p>
        </div>
        <span
          className={`h-5 w-5 rounded-full flex items-center justify-center transition ${
            data.saveMeasurements ? "bg-gold" : "border border-cream/30"
          }`}
        >
          {data.saveMeasurements && <Check className="h-3 w-3 text-navy-deep" strokeWidth={3} />}
        </span>
      </button>

      <NavRow onBack={onBack} onNext={onNext} />
    </div>
  );
}

function Review({ data, isAuthenticated, loading, onBack, onNext }: any) {
  return (
    <div className="space-y-5">
      <h2 className="font-display text-xl text-cream">Account review</h2>
      <div className="rounded-2xl border border-gold/30 bg-cream divide-y divide-navy/10">
        <Row label="Name" value={data.name} />
        <Row label="Email" value={data.email} />
        <Row label="Phone" value={data.phone || "—"} />
        <Row label="Address" value={`${data.address}, ${data.city}${data.state ? `, ${data.state}` : ""} ${data.pincode}`} />
        <Row label="Measurements" value={data.saveMeasurements ? "Enabled in profile" : "Manual per order"} />
      </div>
      <div className="rounded-2xl border border-gold/30 bg-gold/10 p-4 flex items-start gap-3">
        <ShieldCheck className="h-4 w-4 text-gold mt-0.5 shrink-0" />
        <p className="text-xs text-cream/85">
          {isAuthenticated
            ? "Confirm your profile details to enter your customer dashboard."
            : "We'll send a 6-digit verification code to your email to activate your account."}
        </p>
      </div>
      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          disabled={loading}
          className="text-cream/70 hover:text-cream hover:bg-white/10 rounded-xl gap-1"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button
          type="button"
          disabled={loading}
          onClick={onNext}
          className="h-11 px-6 rounded-xl bg-gradient-gold text-navy-deep font-semibold shadow-glow gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Processing...
            </>
          ) : isAuthenticated ? (
            <>
              Save & Continue <Check className="h-4 w-4" strokeWidth={3} />
            </>
          ) : (
            <>
              Send OTP & Continue <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function Done({ onFinish }: { onFinish: () => void }) {
  return (
    <div className="text-center py-4">
      <div className="mx-auto h-20 w-20 rounded-full bg-gradient-gold flex items-center justify-center shadow-glow animate-scale-in">
        <Check className="h-10 w-10 text-navy-deep" strokeWidth={3} />
      </div>
      <h3 className="font-display text-2xl text-cream mt-5">You're in.</h3>
      <p className="text-cream/70 text-sm mt-2">Your perfect stitch starts here.</p>
      <div className="inline-flex items-center gap-2 mt-4 px-3 py-1 rounded-full border border-gold/40 bg-gold/10">
        <Sparkles className="h-3 w-3 text-gold" />
        <span className="text-[11px] text-gold uppercase tracking-[0.22em]">Atelier Member</span>
      </div>
      <Button
        onClick={onFinish}
        className="mt-6 h-12 px-7 rounded-xl bg-gradient-gold text-navy-deep font-semibold shadow-glow gap-2 group"
      >
        Enter your wardrobe <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition" />
      </Button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 text-sm">
      <span className="text-[11px] uppercase tracking-[0.18em] text-navy/50">{label}</span>
      <span className="text-navy font-medium text-right max-w-[60%]">{value}</span>
    </div>
  );
}

function NavRow({ onBack, onNext, submitNext }: { onBack?: () => void; onNext: () => void; submitNext?: boolean }) {
  return (
    <div className="flex items-center justify-between pt-2">
      {onBack ? (
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          className="text-cream/70 hover:text-cream hover:bg-white/10 rounded-xl gap-1"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      ) : (
        <span />
      )}
      <Button
        type={submitNext ? "submit" : "button"}
        onClick={submitNext ? undefined : onNext}
        className="h-11 px-6 rounded-xl bg-gradient-gold text-navy-deep font-semibold shadow-glow gap-2"
      >
        Next <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

function Floating({
  icon,
  label,
  type = "text",
  value,
  disabled,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  type?: string;
  value: string;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/80">{icon}</span>
      <Input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="peer pl-10 pt-5 pb-1 h-14 bg-cream border-cream/15 text-navy rounded-xl focus-visible:ring-gold/40 focus-visible:border-gold/50 placeholder-transparent disabled:opacity-75"
        placeholder={label}
        id={label}
      />
      <label
        htmlFor={label}
        className={`absolute left-10 transition-all pointer-events-none ${
          value
            ? "top-1.5 text-[10px] tracking-[0.18em] uppercase text-gold"
            : "top-1/2 -translate-y-1/2 text-sm text-navy/50 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:tracking-[0.18em] peer-focus:uppercase peer-focus:text-gold"
        }`}
      >
        {label}
      </label>
    </div>
  );
}
