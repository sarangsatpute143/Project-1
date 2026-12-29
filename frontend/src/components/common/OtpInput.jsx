import { useRef } from "react";

/**
 * 6-box verification code input supporting typing, Backspace navigation, and paste.
 */
export default function OtpInput({
  length = 6,
  value = "",
  onChange,
  disabled = false,
}) {
  const inputRefs = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  function updateCode(nextDigits) {
    onChange(nextDigits.join("").slice(0, length));
  }

  function handleDigitChange(index, rawValue) {
    const clean = rawValue.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      updateCode(next);
      return;
    }

    // Handle multi-digit autofill or typing multiple numbers quickly
    const next = [...digits];
    for (let offset = 0; offset < clean.length && index + offset < length; offset++) {
      next[index + offset] = clean[offset];
    }
    updateCode(next);

    const focusIndex = Math.min(index + clean.length, length - 1);
    inputRefs.current[focusIndex]?.focus();
  }

  function handleKeyDown(index, event) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(event) {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, length);
    if (!pasted) return;

    const next = Array.from({ length }, (_, idx) => pasted[idx] || "");
    updateCode(next);

    const focusIndex = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIndex]?.focus();
  }

  return (
    <div className="otp-grid" role="group" aria-label="6-digit verification code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          disabled={disabled}
          className={digit ? "otp-box has-value" : "otp-box"}
          aria-label={`Digit ${index + 1}`}
          onChange={(e) => handleDigitChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
        />
      ))}
    </div>
  );
}
