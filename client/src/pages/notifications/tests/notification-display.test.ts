import { describe, it, expect } from "vitest";
import {
  formatWhen,
  getTypeLabel,
  notificationPath,
} from "../notificationDisplay";
import {
  Notification,
  NotificationType,
} from "@/features/notifications/types/notifications";

const base: Notification = {
  id: "n1",
  type: NotificationType.LIKE,
  title: "mariana liked Muted Greens",
  message: "A new like on your preset",
  isRead: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  recipientId: "u1",
};

describe("notificationPath", () => {
  it("prefers the link the server gives", () => {
    expect(
      notificationPath({ ...base, link: "/preset/muted", discussionId: "d1" })
    ).toBe("/preset/muted");
  });

  it("falls back to the discussion, then the item", () => {
    expect(notificationPath({ ...base, discussionId: "d1" })).toBe(
      "/discussions/d1"
    );
    expect(
      notificationPath({
        ...base,
        linkedItem: { type: "FILMSIM", id: "f1", title: "K64", slug: "k64" },
      })
    ).toBe("/filmsim/k64");
  });

  it("has nowhere to go for a notice about removed content", () => {
    expect(
      notificationPath({
        ...base,
        type: NotificationType.ADMIN_ACTION,
        link: null,
      })
    ).toBe(null);
  });
});

describe("formatWhen", () => {
  it("reads ISO dates and the old epoch-millisecond strings", () => {
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    expect(
      formatWhen({ ...base, createdAt: new Date(fiveMinutesAgo).toISOString() })
    ).toBe("5 minutes ago");
    expect(formatWhen({ ...base, createdAt: String(fiveMinutesAgo) })).toBe(
      "5 minutes ago"
    );
  });

  it("uses activityAt when grouped activity moved it up", () => {
    const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const recent = new Date(Date.now() - 60 * 1000).toISOString();
    expect(formatWhen({ ...base, createdAt: old, activityAt: recent })).toBe(
      "1 minute ago"
    );
  });

  it("says Recently rather than Invalid Date", () => {
    expect(formatWhen({ ...base, createdAt: "not a date" })).toBe("Recently");
  });
});

describe("getTypeLabel", () => {
  it("labels the new kinds", () => {
    expect(getTypeLabel(NotificationType.SAVE)).toBe("Save");
    expect(getTypeLabel(NotificationType.ADMIN_ACTION)).toBe("Admin");
    expect(getTypeLabel(NotificationType.REPORT_UPDATE)).toBe("Report");
  });
});
