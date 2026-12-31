import { expect, it } from "vitest";
import {
  browserHistoryClearSince,
  listBrowserHistoryRows,
  groupBrowserHistoryRowsByDay,
  dayLabel,
} from "../desktop/src/patterns/browserHistoryRows";

it("matches every word across address and title, newest first, without changing suggestions", () => {
  const now = new Date(2026, 2, 10, 9).getTime();
  const old = new Date(2026, 2, 9, 21).getTime();
  const visits = [
    { title: "Issue 1", url: "https://docs.test/1", lastVisitedAt: old },
    {
      title: "Not docs",
      url: "https://other.test/",
      lastVisitedAt: now - 3600000,
    },
    { title: "Issue 2", url: "https://docs.test/2", lastVisitedAt: now },
  ];
  const rows = listBrowserHistoryRows(visits, "docs   ISSUE");
  expect(rows.map((row) => row.title)).toEqual(["Issue 2", "Issue 1"]);
  expect(visits[0]?.title).toBe("Issue 1");
  expect(
    groupBrowserHistoryRowsByDay(rows).map((day) =>
      dayLabel(day.startsAt, now),
    ),
  ).toEqual(["Today", "Yesterday"]);
  expect(browserHistoryClearSince("today", now)).toBe(
    new Date(2026, 2, 10).getTime(),
  );
  expect(browserHistoryClearSince("hour", now)).toBe(now - 3600000);
  expect(browserHistoryClearSince("all", now)).toBeUndefined();
});
