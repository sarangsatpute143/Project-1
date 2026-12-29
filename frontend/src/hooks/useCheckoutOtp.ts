import { useCallback, useState } from "react";
import { sendOtp, verifyOtp } from "../services/api";
import { formatPhoneWithCountryCode } from "../utils/format";

/**
 * Manages optional SMS OTP phone verification state during checkout.
 */
export default function useCheckoutOtp(phone: string) {
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");

  const resetOtp = useCallback(() => {
    setOtpSent(false);
    setOtpVerified(false);
    setOtpMessage("");
  }, []);

  const requestOtp = useCallback(async () => {
    setOtpBusy(true);
    setOtpMessage("");

    try {
      await sendOtp(formatPhoneWithCountryCode(phone));
      setOtpSent(true);
      setOtpVerified(false);
      setOtpMessage("Verification code sent by SMS.");
    } catch (err) {
      setOtpMessage(
        err instanceof Error
          ? err.message
          : "Could not send verification code.",
      );
    } finally {
      setOtpBusy(false);
    }
  }, [phone]);

  const confirmOtp = useCallback(async () => {
    setOtpBusy(true);
    setOtpMessage("");

    try {
      await verifyOtp(formatPhoneWithCountryCode(phone), otpCode.trim());
      setOtpVerified(true);
      setOtpMessage("Phone number verified successfully!");
    } catch (err) {
      setOtpVerified(false);
      setOtpMessage(
        err instanceof Error
          ? err.message
          : "Invalid or expired verification code.",
      );
    } finally {
      setOtpBusy(false);
    }
  }, [phone, otpCode]);

  return {
    otpCode,
    setOtpCode,
    otpSent,
    otpVerified,
    otpBusy,
    otpMessage,
    resetOtp,
    requestOtp,
    confirmOtp,
  };
}
