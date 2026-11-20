import type { ProductFormData } from "@/schemas/product";

export const EXPIRATION_ALERT_HOURS = 48;

const HOUR_IN_MS = 60 * 60 * 1000;

export type ExpirationStatus = "none" | "ok" | "expiring-soon" | "expired";

type DateLike = Date | string | null | undefined;

export function getExpirationInstant(date: DateLike): Date | null {
  if (!date) return null;

  const instant = new Date(date);

  if (Number.isNaN(instant.getTime())) return null;

  instant.setHours(23, 59, 59, 999);

  return instant;
}

export function getExpirationStatus(
  date: DateLike,
  now: Date = new Date(),
): ExpirationStatus {
  const instant = getExpirationInstant(date);

  if (!instant) return "none";

  const remaining = instant.getTime() - now.getTime();

  if (remaining < 0) return "expired";
  if (remaining <= EXPIRATION_ALERT_HOURS * HOUR_IN_MS) return "expiring-soon";

  return "ok";
}

function byExpiration(a: ProductFormData, b: ProductFormData) {
  return (
    (getExpirationInstant(a.expirationDate)?.getTime() ?? 0) -
    (getExpirationInstant(b.expirationDate)?.getTime() ?? 0)
  );
}

export function getExpirationAlerts(
  products: ProductFormData[],
  now: Date = new Date(),
) {
  const withStatus = (status: ExpirationStatus) =>
    products
      .filter((product) => getExpirationStatus(product.expirationDate, now) === status)
      .sort(byExpiration);

  return {
    expiringSoon: withStatus("expiring-soon"),
    expired: withStatus("expired"),
  };
}