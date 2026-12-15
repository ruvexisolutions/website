"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { RuvexiLogo } from "@/components/brand/ruvexi-logo";
import {
  Lock,
  User,
  Phone,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Mail,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { RuvexiApi } from "@/lib/api-client";

export default function AcceptInvitationPage() {
  const params = useParams();
  const router = useRouter();
  const { user, setSession, showToast } = useRuvexi();
  const token = params?.token as string;

  const [isLoading, setIsLoading] = useState(true);
  const [inviteData, setInviteData] = useState<{
    valid: boolean;
    isSalonLink?: boolean;
    email?: string | null;
    phone?: string | null;
    inviteType?: "email" | "phone";
    requiresEmail?: boolean;
    role?: string;
    salonName: string;
    salonId: string;
    branchId?: string;
    branchName?: string;
    expiresAt: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [requiresExistingLogin, setRequiresExistingLogin] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");

  // Flow State
  const [step, setStep] = useState<"details" | "verify_otp">("details");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!token) return;

    async function checkToken() {
      setIsLoading(true);
      try {
        const data = await RuvexiApi.getInvitation(token);
        setInviteData(data);
        if (data.email) {
          setEmail(data.email);
        }
        if (data.phone) {
          setPhone(data.phone);
        }
      } catch (err: any) {
        setError(err?.message || "Invitation link is invalid or has expired.");
      } finally {
        setIsLoading(false);
      }
    }

    checkToken();
  }, [token]);

  // Handle Resend Cooldown Timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Step 1: Send OTP to Invited / Recovery Email
  const isAuthenticatedInvitedUser =
    !!user?.email &&
    !!inviteData?.email &&
    user.email.trim().toLowerCase() === inviteData.email.trim().toLowerCase();

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setRequiresExistingLogin(false);
    const cleanEmail = (
      inviteData?.inviteType === "email" && inviteData?.email
        ? inviteData.email
        : email
    ).trim().toLowerCase();

    if (!isAuthenticatedInvitedUser) {
      if (!name.trim()) {
        const msg = "Please enter your full name.";
        setFormError(msg);
        showToast(msg, "error");
        return;
      }
      if (password.length < 6) {
        const msg = "Password must be at least 6 characters.";
        setFormError(msg);
        showToast(msg, "error");
        return;
      }
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      const msg = "Please enter a valid work email address.";
      setFormError(msg);
      showToast(msg, "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await RuvexiApi.requestInvitationOtp(
        token,
        name.trim() || user?.name || "Receptionist",
        cleanEmail
      );
      if (res?.success) {
        setStep("verify_otp");
        setResendCooldown(30);
        if (res.dev_otp) {
          setDevOtp(res.dev_otp);
        }
        showToast(res.message || `Verification code sent to ${cleanEmail}`, "success");
      } else {
        const msg = "Failed to send verification code. Please try again.";
        setFormError(msg);
        showToast(msg, "error");
      }
    } catch (err: any) {
      const msg = err?.message || "Failed to send verification code. Please try again.";
      if (msg.toLowerCase().includes("sign in first")) {
        setRequiresExistingLogin(true);
      }
      setFormError(msg);
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isSubmitting) return;
    setFormError(null);
    const cleanEmail = (
      inviteData?.inviteType === "email" && inviteData?.email
        ? inviteData.email
        : email
    ).trim().toLowerCase();
    setIsSubmitting(true);
    try {
      const res = await RuvexiApi.requestInvitationOtp(
        token,
        name.trim() || user?.name || "Receptionist",
        cleanEmail
      );
      if (res?.success) {
        setResendCooldown(30);
        if (res.dev_otp) {
          setDevOtp(res.dev_otp);
        }
        showToast(res.message || "New verification code sent!", "success");
      }
    } catch (err: any) {
      const msg = err?.message || "Could not resend verification code.";
      setFormError(msg);
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: Verify OTP and Complete Enrollment
  const handleVerifyAndComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanOtp = otp.trim();
    if (cleanOtp.length < 6) {
      const msg = "Please enter the complete 6-digit verification code.";
      setFormError(msg);
      showToast(msg, "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanEmail = (
        inviteData?.inviteType === "email" && inviteData?.email
          ? inviteData.email
          : email
      ).trim().toLowerCase();
      const data = await RuvexiApi.acceptInvitation({
        token,
        name: isAuthenticatedInvitedUser ? (user?.name || name.trim() || "Receptionist") : name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        ...(isAuthenticatedInvitedUser ? {} : { password }),
        otp: cleanOtp,
      });

      if (data?.success) {
        if (data.user && data.salon) {
          setSession(data.user, data.salon, data.token);
        }
        const enrolledRole = String(data.user?.role || inviteData?.role || "").toUpperCase();
        const effMode = String(data.user?.effectiveBillingMode || data.salon?.effectiveBillingMode || data.salon?.billingMode || "").toLowerCase();
        showToast(
          data.message || (enrolledRole === "SALON_STAFF" ? "Account activated! Welcome to Ruvexi." : "Account activated! Welcome to the Front Desk."),
          "success"
        );
        if (enrolledRole === "SALON_STAFF") {
          router.push(effMode === "staff_self_billing" ? "/pos" : "/customers");
        } else {
          router.push("/front-desk");
        }
      } else {
        const msg = data?.detail || "Failed to verify invitation";
        setFormError(msg);
        showToast(msg, "error");
      }
    } catch (err: any) {
      const msg = err?.message || "Verification failed. Please check the code and try again.";
      if (msg.toLowerCase().includes("sign in first")) {
        setRequiresExistingLogin(true);
      }
      setFormError(msg);
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2E7D5] text-[#36251D] flex flex-col justify-center items-center p-4 selection:bg-[#36251D]/30">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Logo */}
        <div className="text-center space-y-2">
          <div className="inline-block">
            <RuvexiLogo size="md" variant="dark" showSubtitle={true} />
          </div>
          <p className="text-xs text-[#756257] tracking-wide font-mono uppercase">
            {inviteData?.role === "SALON_STAFF" ? "Stylist / Staff Enrollment Portal" : "Receptionist Enrollment Portal"}
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#36251D]/10 rounded-full blur-3xl pointer-events-none" />

          {isLoading ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#36251D] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-[#9A8678]">Verifying salon invitation...</p>
            </div>
          ) : error ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/30 flex items-center justify-center text-[#EF4444] mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#36251D]">Invalid Invitation</h3>
                <p className="text-xs text-[#756257] leading-relaxed">{error}</p>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#E4CFB7] hover:bg-[#D9C8B3] text-[#36251D] text-xs font-bold transition-all"
              >
                Go to Sign In
              </Link>
            </div>
          ) : step === "details" ? (
            /* STEP 1: Details Form */
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="text-center space-y-1 pb-2 border-b border-[#D9C8B3]">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600/10 border border-emerald-600/25 text-emerald-800 text-[11px] font-semibold mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{inviteData?.role === "SALON_STAFF" ? "Authorized Stylist / Staff Portal" : "Authorized Receptionist Portal"}</span>
                </div>
                <h2 className="text-lg font-serif font-bold text-[#36251D]">
                  Join {inviteData?.salonName}
                </h2>
                {inviteData?.branchName && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] text-[11px] font-mono font-medium">
                    <span>🏢 Studio Branch:</span>
                    <span className="text-[#36251D] font-bold">{inviteData.branchName}</span>
                  </div>
                )}
                <p className="text-[11px] text-[#9A8678] mt-1">
                  {inviteData?.role === "SALON_STAFF"
                    ? "Create your personal stylist profile to manage your branch clients and self-billing."
                    : "Create your personal front desk receptionist profile below."}
                </p>
              </div>

              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-[#756257] uppercase tracking-wider block">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#9A8678] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="w-full bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
                  />
                </div>
              </div>

              {/* Work / Recovery Email Address */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-[#756257] uppercase tracking-wider block">
                  {inviteData?.requiresEmail
                    ? "Your Email Address (For OTP & Password Reset)"
                    : inviteData?.inviteType === "email" && inviteData?.email
                      ? "Invited Work Email Address"
                      : "Your Work Email Address"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#9A8678] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    readOnly={inviteData?.inviteType === "email" && !!inviteData?.email}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@your-salon.com"
                    className="w-full bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D] read-only:opacity-80"
                  />
                </div>
                <span className="text-[10px] text-[#9A8678] block">
                  {inviteData?.requiresEmail
                    ? "Required to receive your verification OTP and reset your password via email."
                    : "Verification OTP code and password reset emails will be sent to this address."}
                </span>
              </div>

              {!isAuthenticatedInvitedUser && (
                <>
                  {/* Phone */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono text-[#756257] uppercase tracking-wider block">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#9A8678] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98450 00000"
                        className="w-full bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono text-[#756257] uppercase tracking-wider block">
                      Create Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#9A8678] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                    <span className="text-[10px] text-[#9A8678] block">Minimum 6 characters</span>
                  </div>
                </>
              )}

              {formError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700">
                  {formError}
                </div>
              )}

              {requiresExistingLogin && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-600/30 text-xs text-[#36251D] space-y-2">
                  <p>An account already exists for {email}. Please sign in first, then return to accept this invitation.</p>
                  <Link
                    href={`/login?next=/join/${token}`}
                    className="inline-flex items-center gap-1.5 font-bold text-[#36251D] underline"
                  >
                    Sign In to Continue <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50 mt-2"
              >
                {isSubmitting ? (
                  <span>Sending Verification Code...</span>
                ) : (
                  <>
                    <span>Verify Email & Complete</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* STEP 2: OTP Verification Form */
            <form onSubmit={handleVerifyAndComplete} className="space-y-5">
              <div className="text-center space-y-2 pb-2 border-b border-[#D9C8B3]">
                <div className="w-12 h-12 rounded-2xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] mx-auto">
                  <Mail className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-[#36251D]">Verify Your Email</h2>
                  <p className="text-xs text-[#756257] leading-relaxed">
                    We sent a 6-digit verification code to:
                    <br />
                    <span className="text-[#36251D] font-semibold">{email}</span>
                  </p>
                </div>
              </div>

              {/* Dev helper notice if Resend is pending */}
              {devOtp && (
                <div className="p-3 bg-[#36251D]/10 border border-[#36251D]/30 rounded-xl text-center space-y-1">
                  <p className="text-[10px] text-[#9A8678] uppercase tracking-wider">Test Environment Code</p>
                  <p className="text-lg font-mono font-bold text-[#36251D] tracking-widest">{devOtp}</p>
                </div>
              )}

              {formError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700">
                  {formError}
                </div>
              )}

              {requiresExistingLogin && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-600/30 text-xs text-[#36251D] space-y-2">
                  <p>An account already exists for {email}. Please sign in first, then return to accept this invitation.</p>
                  <Link
                    href={`/login?next=/join/${token}`}
                    className="inline-flex items-center gap-1.5 font-bold text-[#36251D] underline"
                  >
                    Sign In to Continue <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {/* OTP Input */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-[#756257] uppercase tracking-wider block text-center">
                  Enter 6-Digit OTP Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#9A8678] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="w-full bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl pl-10 pr-4 py-3 text-center text-lg font-mono tracking-[0.5em] text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#9A8678]">
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setStep("details");
                  }}
                  className="flex items-center gap-1 text-[#756257] hover:text-[#36251D] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit details</span>
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || isSubmitting}
                  className="flex items-center gap-1 text-[#36251D] hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSubmitting ? "animate-spin" : ""}`} />
                  <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || otp.trim().length !== 6}
                className="w-full py-3 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Verifying & Enrolling...</span>
                ) : (
                  <>
                    <span>Verify & Let Me In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-[#9A8678]">
          Already have account access?{" "}
          <Link href="/login" className="text-[#36251D] hover:underline font-semibold">
            Sign In here
          </Link>
        </div>
      </div>
    </div>
  );
}
