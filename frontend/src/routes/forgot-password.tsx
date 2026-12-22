import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AuthShell } from "@/components/AuthShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Mail, Lock, ArrowRight, ArrowLeft, Check, EyeOff, Eye, AlertCircle, Loader2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export const Route = createFileRoute("/forgot-password")({ component: ForgotPassword });

type Step = "email" | "otp" | "reset" | "success";

function ForgotPassword() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { forgotPassword, verifyResetOtp, resetPassword } = useAuth();

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setStep("otp");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to send OTP. Please check your email address.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (otpValue: string) => {
    setError("");
    setLoading(true);
    try {
      await verifyResetOtp(email.trim(), otpValue);
      setStep("reset");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid or expired OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim(), password);
      setStep("success");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={
        step === "email" ? "Forgot Password" :
        step === "otp" ? "Verify OTP" :
        step === "reset" ? "Reset Password" : "Password Reset"
      }
      subtitle={
        step === "email" ? "Enter your email to receive a reset code." :
        step === "otp" ? `We sent a code to ${email}` :
        step === "reset" ? "Enter your new password below." : "Your password has been successfully updated."
      }
      footer={
        step !== "success" && (
          <span>
            Remember your password?{" "}
            <Link to={"/login" as any} className="text-gold hover:underline font-medium">Sign in</Link>
          </span>
        )
      }
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-rose-300 text-xs animate-in fade-in duration-200">
          <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {step === "email" && (
        <form onSubmit={handleSendOtp} className="space-y-5">
          <Field icon={<Mail className="h-4 w-4" />} label="Email">
            <Input
              type="email"
              required
              placeholder="you@atelier.com"
              className={inputCls}
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (error) setError(""); }}
            />
          </Field>
          <Button type="submit" disabled={loading} className="w-full h-12 rounded-xl bg-gradient-gold text-navy-deep font-semibold shadow-glow gap-2 group disabled:opacity-50">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Sending...
              </>
            ) : (
              <>
                Send Reset Code <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition" />
              </>
            )}
          </Button>
        </form>
      )}

      {step === "otp" && (
        <OtpStep
          onVerify={handleVerifyOtp}
          loading={loading}
          onBack={() => { setError(""); setStep("email"); }}
          onClearError={() => error && setError("")}
        />
      )}

      {step === "reset" && (
        <form onSubmit={handleResetPassword} className="space-y-5">
          <Field icon={<Lock className="h-4 w-4" />} label="New Password">
            <PasswordField value={password} onChange={(v: string) => { setPassword(v); if (error) setError(""); }} />
          </Field>
          <Field icon={<Lock className="h-4 w-4" />} label="Confirm New Password">
            <PasswordField value={confirmPassword} onChange={(v: string) => { setConfirmPassword(v); if (error) setError(""); }} />
          </Field>
          <Button type="submit" disabled={loading} className="w-full h-12 rounded-xl bg-gradient-gold text-navy-deep font-semibold shadow-glow gap-2 group disabled:opacity-50">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Resetting...
              </>
            ) : (
              <>
                Reset Password <Check className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      )}

      {step === "success" && (
        <div className="text-center py-4">
          <div className="mx-auto h-20 w-20 rounded-full bg-gradient-gold flex items-center justify-center shadow-glow animate-scale-in">
            <Check className="h-10 w-10 text-navy-deep" strokeWidth={3} />
          </div>
          <p className="text-cream mt-6 font-display text-lg">Password Updated</p>
          <Link to={"/login" as any}>
            <Button className="mt-8 w-full h-12 rounded-xl bg-gradient-gold text-navy-deep font-semibold shadow-glow">
              Sign in now
            </Button>
          </Link>
        </div>
      )}
    </AuthShell>
  );
}

function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        type={show ? "text" : "password"}
        required
        placeholder="••••••••"
        className={`${inputCls} pr-10`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        aria-label={show ? "Hide password" : "Show password"}
        onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/60 hover:text-gold transition"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function OtpStep({
  onVerify, loading, onBack, onClearError,
}: {
  onVerify: (otp: string) => void;
  loading: boolean;
  onBack: () => void;
  onClearError: () => void;
}) {
  const [code, setCode] = useState<string[]>(["", "", "", "", "", ""]);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => { inputs.current[0]?.focus(); }, []);

  const setChar = (i: number, v: string) => {
    const ch = v.replace(/\D/g, "").slice(-1);
    const next = [...code];
    next[i] = ch;
    setCode(next);
    onClearError();
    if (ch && i < 5) inputs.current[i + 1]?.focus();
  };
  const onKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !code[i] && i > 0) inputs.current[i - 1]?.focus();
  };
  const full = code.join("");
  const ready = full.length === 6;

  return (
    <div className="space-y-6">
      <div className="flex justify-between gap-2">
        {code.map((c, i) => (
          <input
            key={i}
            ref={(el) => { inputs.current[i] = el; }}
            value={c}
            onChange={(e) => setChar(i, e.target.value)}
            onKeyDown={(e) => onKey(i, e)}
            inputMode="numeric"
            maxLength={1}
            className="h-14 w-11 sm:w-12 text-center text-2xl font-display text-cream bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-gold focus:bg-white/10 transition"
          />
        ))}
      </div>
      <Button
        type="button"
        disabled={!ready || loading}
        onClick={() => onVerify(full)}
        className="w-full h-12 rounded-xl bg-gradient-gold text-navy-deep font-semibold shadow-glow disabled:opacity-50 gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
          </>
        ) : (
          "Verify OTP"
        )}
      </Button>
      <button type="button" onClick={onBack} className="w-full text-center text-xs text-cream/60 hover:text-gold flex items-center justify-center gap-1 transition">
        <ArrowLeft className="h-3 w-3" /> Change email
      </button>
    </div>
  );
}

const inputCls = "bg-white/5 border-white/10 text-cream placeholder:text-white/30 h-11 rounded-xl focus-visible:ring-gold/40 focus:bg-white/10 transition-all";

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-cream/50">
        <span className="text-gold">{icon}</span>{label}
      </label>
      {children}
    </div>
  );
}







