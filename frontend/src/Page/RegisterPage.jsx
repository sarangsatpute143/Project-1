import RegisterFormStep from "../components/auth/RegisterFormStep";
import RegisterOtpStep from "../components/auth/RegisterOtpStep";
import RegisterSuccessStep from "../components/auth/RegisterSuccessStep";
import usePageTitle from "../hooks/usePageTitle";
import useRegistrationFlow from "../hooks/useRegistrationFlow";
import "../css/LoginPage.css";
import "../css/Register.css";

/**
 * 3-Stage MarketHub Registration page:
 * Stage 1 ("form"): RegisterFormStep
 * Stage 2 ("otp"): RegisterOtpStep
 * Stage 3 ("success"): RegisterSuccessStep
 */
export default function RegisterPage() {
  usePageTitle("Create Account");
  const reg = useRegistrationFlow();

  if (reg.step === "success") {
    return <RegisterSuccessStep onContinue={reg.continueAfterSuccess} />;
  }

  if (reg.step === "otp") {
    return (
      <RegisterOtpStep
        method={reg.method}
        otpTarget={reg.otpTarget}
        devCodeHint={reg.devCodeHint}
        otp={reg.otp}
        setOtp={reg.setOtp}
        resendSeconds={reg.resendSeconds}
        busy={reg.busy}
        error={reg.error}
        onSubmit={reg.handleVerifyAndCreate}
        onResend={reg.handleResendOtp}
        onEditDetails={() => {
          reg.setStep("form");
          reg.setError("");
        }}
      />
    );
  }

  return (
    <RegisterFormStep
      method={reg.method}
      onMethodSwitch={reg.handleMethodSwitch}
      name={reg.name}
      setName={reg.setName}
      email={reg.email}
      setEmail={reg.setEmail}
      phone={reg.phone}
      setPhone={reg.setPhone}
      password={reg.password}
      setPassword={reg.setPassword}
      confirmPassword={reg.confirmPassword}
      setConfirmPassword={reg.setConfirmPassword}
      acceptedTerms={reg.acceptedTerms}
      setAcceptedTerms={reg.setAcceptedTerms}
      busy={reg.busy}
      error={reg.error}
      onSubmit={reg.handleStartRegistration}
      onGoogleSignUp={reg.handleGoogleSignUp}
      onGoogleError={(message) => reg.setError(message)}
    />
  );
}
