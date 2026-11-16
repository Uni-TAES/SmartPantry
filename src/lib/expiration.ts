export type ExpirationStatus =
    | "none"
    | "fresh"
    | "expiring-soon"
    | "expired";

const EXPIRATION_WINDOW_MS = 48 * 60 * 60 * 1000;

export function toDateInput(date: Date | null): string {
    if (!date) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function fromDateInput(value: string): Date | null {
    if (!value) return null;

    return new Date(`${value}T00:00:00`);
}

export function getExpirationStatus(
    date: Date | null,
    now: Date = new Date(),
): ExpirationStatus {
    if (!date) return "none";

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const remaining = endOfDay.getTime() - now.getTime();

    if (remaining < 0) return "expired";
    if (remaining <= EXPIRATION_WINDOW_MS) return "expiring-soon";

    return "fresh";
}