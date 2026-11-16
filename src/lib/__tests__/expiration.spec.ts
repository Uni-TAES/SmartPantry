import { describe, expect, it } from "vitest";
import {
    getExpirationStatus,
    toDateInput,
    fromDateInput,
} from "../expiration";

describe("Expiration dates", () => {
    const now = new Date(2027, 6, 15, 12);

    it("has no expiration status without a date", () => {
        expect(getExpirationStatus(null, now)).toBe("none");
    });

    it("marks a previous day as expired", () => {
        expect(
            getExpirationStatus(new Date(2027, 6, 14), now),
        ).toBe("expired");
    });

    it("keeps today's products valid and expiring soon", () => {
        expect(
            getExpirationStatus(new Date(2027, 6, 15), now),
        ).toBe("expiring-soon");
    });

    it("includes expiration within the next 48 hours", () => {
        expect(
            getExpirationStatus(new Date(2027, 6, 16), now),
        ).toBe("expiring-soon");
    });

    it("marks later expiration as fresh", () => {
        expect(
            getExpirationStatus(new Date(2027, 6, 17), now),
        ).toBe("fresh");
    });

    it("includes the exact 48-hour boundary", () => {
        const expiration = new Date(2027, 6, 17);
        const endOfDay = new Date(2027, 6, 17, 23, 59, 59, 999);
        const reference = new Date(endOfDay.getTime() - 48 * 60 * 60 * 1000);

        expect(getExpirationStatus(expiration, reference))
            .toBe("expiring-soon");

        expect(
            getExpirationStatus(expiration, new Date(reference.getTime() - 1)),
        ).toBe("fresh");
    });

    it("expires only after the end of the selected day", () => {
        const expiration = new Date(2027, 6, 15);

        expect(
            getExpirationStatus(
                expiration,
                new Date(2027, 6, 15, 23, 59, 59, 999),
            ),
        ).toBe("expiring-soon");

        expect(
            getExpirationStatus(expiration, new Date(2027, 6, 16)),
        ).toBe("expired");
    });

    it("preserves a summer calendar date when editing", () => {
        const date = fromDateInput("2027-07-15");

        expect(date?.getFullYear()).toBe(2027);
        expect(date?.getMonth()).toBe(6);
        expect(date?.getDate()).toBe(15);
        expect(toDateInput(date)).toBe("2027-07-15");
    });

    it("handles an empty date input", () => {
        expect(fromDateInput("")).toBeNull();
        expect(toDateInput(null)).toBe("");
    });

    it("does not mutate the original date", () => {
        const expiration = new Date(2027, 6, 15);
        const originalTime = expiration.getTime();

        getExpirationStatus(expiration, now);

        expect(expiration.getTime()).toBe(originalTime);
    });
});