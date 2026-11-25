
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isNonEmpty(value: string): boolean {
  return value.trim().length > 0;
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8;
}

export function isValidAmount(amount: number): boolean {
  return Number.isFinite(amount) && amount > 0;
}

export function isValidRiskScore(score: number): boolean {
  return Number.isFinite(score) && score >= 0 && score <= 100;
}

export function validateRequiredFields(
  values: Record<string, string>
): string[] {
  return Object.entries(values)
    .filter(([, value]) => !value.trim())
    .map(([key]) => `${key} is required.`);
}
