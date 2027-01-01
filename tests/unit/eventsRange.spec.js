// Unit tests for the events time-range fetch helper (src/utils/eventsRange.js).
import { expect } from "chai";
import {
  EVENT_RANGE_OPTIONS,
  sinceDate,
  buildEventWheres,
} from "@/utils/eventsRange";

describe("eventsRange", () => {
  it("offers Current + 6/12/18/24 months, capped at 24", () => {
    expect(EVENT_RANGE_OPTIONS.map((o) => o.monthsBack)).to.deep.equal([
      0, 6, 12, 18, 24,
    ]);
    expect(EVENT_RANGE_OPTIONS[0].label).to.match(/current/i);
  });

  it("sinceDate(0) is the reference day (current & ongoing)", () => {
    expect(sinceDate(0, "2026-06-23")).to.equal("2026-06-23");
  });

  it("sinceDate(N) is N months earlier", () => {
    expect(sinceDate(6, "2026-06-23")).to.equal("2025-12-23");
    expect(sinceDate(12, "2026-06-23")).to.equal("2025-06-23");
    expect(sinceDate(18, "2026-06-23")).to.equal("2024-12-23");
    expect(sinceDate(24, "2026-06-23")).to.equal("2024-06-23");
  });

  it("sinceDate clamps to the 24-month cap (full fetch never reachable)", () => {
    expect(sinceDate(36, "2026-06-23")).to.equal(sinceDate(24, "2026-06-23"));
    expect(sinceDate(120, "2026-06-23")).to.equal("2024-06-23");
  });

  it("sinceDate treats negative monthsBack as 0", () => {
    expect(sinceDate(-5, "2026-06-23")).to.equal("2026-06-23");
  });

  it("buildEventWheres sets end_gte on events/jobs/grants", () => {
    const w = buildEventWheres(6, "2026-06-23");
    expect(w.eventsWhere).to.deep.equal({
      end: { gte: "2025-12-23T00:00:00.000Z" },
    });
    expect(w.jobsWhere).to.deep.equal({ end: { gte: "2025-12-23" } });
    expect(w.grantsWhere).to.deep.equal({ end: { gte: "2025-12-23" } });
  });

  it("meetingsWhere keeps addToEventCalendar AND adds end_gte", () => {
    const w = buildEventWheres(0, "2026-06-23");
    expect(w.meetingsWhere).to.deep.equal({
      addToEventCalendar: { eq: true },
      end: { gte: "2026-06-23T00:00:00.000Z" },
    });
  });
});
