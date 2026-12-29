export interface PasswordStrengthResult {
  score: number;
  level: "empty" | "weak" | "medium" | "strong";
  label: string;
}

/**
 * Evaluates password strength across length, case mix, digits, and symbols.
 * Returns { score: 0..4, level: "empty"|"weak"|"medium"|"strong", label }.
 */
export function getPasswordStrength(password = ""): PasswordStrengthResult {
  const value = String(password);
  if (!value) {
    return { score: 0, level: "empty", label: "" };
  }

  let points = 0;
  if (value.length >= 8) points += 1;
  if (value.length >= 10) points += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) points += 1;
  if (/\d/.test(value)) points += 1;
  if (/[^A-Za-z0-9]/.test(value)) points += 1;

  if (points <= 2) {
    return { score: Math.max(1, points), level: "weak", label: "Weak password" };
  }
  if (points === 3) {
    return { score: 3, level: "medium", label: "Medium password" };
  }
  return { score: 4, level: "strong", label: "Strong password" };
}
