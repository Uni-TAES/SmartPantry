export { getExpirationStatus } from "@/utils/expiration";
export type { ExpirationStatus } from "@/utils/expiration";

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
