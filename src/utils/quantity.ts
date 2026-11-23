const QUANTITY_PATTERN = /^-?\d+([.,]\d+)?$/;

export function parseQuantity(text: string): number | null {
  const value = text.trim();

  if (value === "") return null;
  if (!QUANTITY_PATTERN.test(value)) return Number.NaN;

  return Number(value.replace(",", "."));
}