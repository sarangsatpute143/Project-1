import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Password input with an optional left icon and a Show / Hide toggle button.
 */
export default function PasswordField({
  id,
  label = "Password",
  name = "password",
  value,
  onChange,
  disabled = false,
  placeholder = "At least 8 characters",
  autoComplete = "current-password",
  minLength = 8,
  required = true,
  leftIcon = null,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="login-field" htmlFor={id}>
      <span>{label}</span>
      <div className="login-password-wrap">
        {leftIcon && (
          <span className="login-input-icon" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          className={leftIcon ? "has-left-icon" : undefined}
          autoComplete={autoComplete}
          disabled={disabled}
          value={value}
          onChange={onChange}
          required={required}
          minLength={minLength}
          placeholder={placeholder}
        />
        <button
          type="button"
          className="login-eye-btn"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-pressed={visible}
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </label>
  );
}
