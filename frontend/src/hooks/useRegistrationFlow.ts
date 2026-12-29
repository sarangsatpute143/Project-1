import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  sendEmailOtp,
  sendOtp,
  verifyEmailOtp,
  verifyOtp,
} from "../services/api";
import type { User } from "../types";
import {
  getPostAuthDestination,
  getSafeRedirectPath,
} from "../utils/authRedirect";
import { formatPhoneWithCountryCode } from "../utils/format";

const OTP_RESEND_SECONDS = 60;

/**
 * Manages the 3-stage customer registration flow (form -> OTP verification -> success).
 */
export default function useRegistrationFlow() {
  const [step, setStep] = useState<"form" | "otp" | "success">("form");
  const [method, setMethod] = useState<"email" | "mobile">("email");

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // OTP state
  const [otp, setOtp] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [devCodeHint, setDevCodeHint] = useState("");

  // Request & result state
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [createdUser, setCreatedUser] = useState<User | null>(null);

  const { user, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = getSafeRedirectPath(location);

  const formattedPhone = formatPhoneWithCountryCode(phone);
  const otpTarget = method === "email" ? email.trim() : formattedPhone;

  useEffect(() => {
    if (user && step !== "success") {
      navigate(getPostAuthDestination(user, redirectTo), { replace: true });
    }
  }, [user, step, navigate, redirectTo]);

  useEffect(() => {
    if (step !== "otp" || resendSeconds <= 0) return;

    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [step, resendSeconds]);

  function handleMethodSwitch(nextMethod: "email" | "mobile") {
    setMethod(nextMethod);
    setError("");
  }

  async function requestVerificationOtp() {
    const res =
      method === "email"
        ? await sendEmailOtp(email.trim())
        : await sendOtp(formattedPhone);
    setDevCodeHint(res?.devCode || "");
    setResendSeconds(OTP_RESEND_SECONDS);
  }

  async function handleStartRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the Terms & Conditions and Privacy Policy.");
      return;
    }

    try {
      setBusy(true);
      await requestVerificationOtp();
      setOtp("");
      setStep("otp");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send verification code. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResendOtp() {
    if (resendSeconds > 0 || busy) return;
    setError("");

    try {
      setBusy(true);
      await requestVerificationOtp();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not resend verification code.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyAndCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (otp.length < 6) {
      setError("Please enter the full 6-digit verification code.");
      return;
    }

    try {
      setBusy(true);
      if (method === "email") {
        await verifyEmailOtp(email.trim(), otp);
      } else {
        await verifyOtp(formattedPhone, otp);
      }

      const newUser = await register(
        name.trim(),
        email.trim(),
        password,
        method === "mobile" ? formattedPhone : "",
      );

      setCreatedUser(newUser);
      setStep("success");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Verification failed. Check your code.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignUp(credential: string) {
    setBusy(true);
    setError("");

    try {
      const newUser = await loginWithGoogle(credential);
      setCreatedUser(newUser);
      setStep("success");
    } finally {
      setBusy(false);
    }
  }

  function continueAfterSuccess() {
    const destination = getPostAuthDestination(createdUser || user, redirectTo);
    navigate(destination, { replace: true });
  }

  return {
    step,
    setStep,
    method,
    handleMethodSwitch,
    name,
    setName,
    email,
    setEmail,
    phone,
    setPhone,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    acceptedTerms,
    setAcceptedTerms,
    otp,
    setOtp,
    otpTarget,
    resendSeconds,
    devCodeHint,
    busy,
    error,
    setError,
    handleStartRegistration,
    handleResendOtp,
    handleVerifyAndCreate,
    handleGoogleSignUp,
    continueAfterSuccess,
  };
}
