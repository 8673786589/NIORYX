
export function formatCurrency(
  amount: number,
  currency = "INR"
): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(
    Number(value) || 0
  );
}

export function formatDate(
  value: string,
  includeTime = false
): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime
      ? { hour: "2-digit", minute: "2-digit" }
      : {}),
  }).format(date);
}

export function formatPercentage(value: number): string {
  return `${(Number(value) || 0).toFixed(2)}%`;
}

export function formatRiskLevel(level: string): string {
  return level.toLowerCase().replace(/^\w/, (letter) =>
    letter.toUpperCase()
  );
}
