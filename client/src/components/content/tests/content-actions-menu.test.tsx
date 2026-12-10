// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import ContentActionsMenu from "../ContentActionsMenu";

const anchor = document.createElement("button");
document.body.appendChild(anchor);

const renderMenu = (props: { isOwner: boolean; canManage?: boolean }) =>
  render(
    <ContentActionsMenu
      anchorEl={anchor}
      open
      onClose={vi.fn()}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      onReport={vi.fn()}
      onToggleBanner={vi.fn()}
      {...props}
    />
  );

afterEach(cleanup);

const items = () => screen.getAllByRole("menuitem").map((item) => item.textContent);

describe("ContentActionsMenu", () => {
  it("gives the owner edit, banner and delete", () => {
    renderMenu({ isOwner: true });
    expect(items()).toEqual(["Edit", "Use as profile banner", "Delete"]);
  });

  it("lets an admin edit and delete someone else's upload, and still report it", () => {
    renderMenu({ isOwner: false, canManage: true });
    expect(items()).toEqual(["Edit as admin", "Delete as admin", "Report"]);
  });

  it("gives other members only Report", () => {
    renderMenu({ isOwner: false });
    expect(items()).toEqual(["Report"]);
  });
});
