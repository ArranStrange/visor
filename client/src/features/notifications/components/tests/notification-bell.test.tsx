// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import { visorTheme as VISORTheme } from "@/theme/VISORTheme";
import NotificationBell from "../NotificationBell";

const state = vi.hoisted(() => ({
  unreadCount: 0,
  refetchNotifications: vi.fn(),
}));

vi.mock("@/context/NotificationContext", () => ({
  useNotifications: () => ({
    unreadCount: state.unreadCount,
    notifications: [],
    loading: false,
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
    refetchNotifications: state.refetchNotifications,
  }),
}));

const renderBell = () =>
  render(
    <ThemeProvider theme={VISORTheme}>
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    </ThemeProvider>
  );

beforeEach(() => {
  state.unreadCount = 0;
  state.refetchNotifications.mockReset();
});
afterEach(cleanup);

describe("NotificationBell", () => {
  it("fetches the list again when the polled unread count changes", () => {
    const { rerender } = renderBell();
    expect(state.refetchNotifications).not.toHaveBeenCalled();

    state.unreadCount = 2;
    rerender(
      <ThemeProvider theme={VISORTheme}>
        <MemoryRouter>
          <NotificationBell />
        </MemoryRouter>
      </ThemeProvider>
    );
    expect(state.refetchNotifications).toHaveBeenCalledTimes(1);
  });

  it("fetches the list again when the drawer opens", () => {
    renderBell();
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(state.refetchNotifications).toHaveBeenCalledTimes(1);
  });
});
