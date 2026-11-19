import { describe, expect, it } from "vitest";
import { getExpirationAlerts, getExpirationStatus } from "../expiration";

const HOUR = 60 * 60 * 1000;

const expiryDay = new Date(2027, 0, 15); // 15 Jan 2027, local time
const endOfExpiryDay = new Date(2027, 0, 15, 23, 59, 59, 999);

function nowBefore(ms: number) {
  return new Date(endOfExpiryDay.getTime() - ms);
}

function product(id: string, name: string, date: Date | null) {
  return {
    id,
    name,
    storage: "Fridge",
    quantity: "1",
    measurementUnit: "unit",
    expirationDate: date,
  };
}

describe("getExpirationStatus", () => {
  it("is expiring soon when well inside the 48 hours", () => {
    expect(getExpirationStatus(expiryDay, nowBefore(24 * HOUR))).toBe("expiring-soon");
  });

  it("is expiring soon exactly at the 48 hour limit", () => {
    expect(getExpirationStatus(expiryDay, nowBefore(48 * HOUR))).toBe("expiring-soon");
  });

  it("is ok 1 ms outside the 48 hour limit", () => {
    expect(getExpirationStatus(expiryDay, nowBefore(48 * HOUR + 1))).toBe("ok");
  });

  it("is ok when the expiration date is far away", () => {
    expect(getExpirationStatus(expiryDay, nowBefore(10 * 24 * HOUR))).toBe("ok");
  });

  it("is expiring soon exactly at the end of the expiration day", () => {
    expect(getExpirationStatus(expiryDay, nowBefore(0))).toBe("expiring-soon");
  });

  it("is expired 1 ms after the end of the expiration day", () => {
    expect(getExpirationStatus(expiryDay, nowBefore(-1))).toBe("expired");
  });

  it("has no status without an expiration date", () => {
    expect(getExpirationStatus(null, nowBefore(HOUR))).toBe("none");
  });

  it("accepts ISO strings (state not hydrated yet)", () => {
    const iso = new Date(2027, 0, 15, 12).toISOString();

    expect(getExpirationStatus(iso, nowBefore(24 * HOUR))).toBe("expiring-soon");
  });
});

describe("getExpirationAlerts", () => {
  it("separates expiring and expired products and sorts them by date", () => {
    const now = new Date(2027, 0, 14, 10, 0, 0);

    const { expiringSoon, expired } = getExpirationAlerts(
      [
        product("1", "Rice", new Date(2027, 0, 30)),
        product("2", "Yogurt", new Date(2027, 0, 15)),
        product("3", "Milk", new Date(2027, 0, 14)),
        product("4", "Bread", new Date(2027, 0, 10)),
        product("5", "Salt", null),
      ],
      now,
    );

    expect(expiringSoon.map((p) => p.name)).toEqual(["Milk", "Yogurt"]);
    expect(expired.map((p) => p.name)).toEqual(["Bread"]);
  });
});