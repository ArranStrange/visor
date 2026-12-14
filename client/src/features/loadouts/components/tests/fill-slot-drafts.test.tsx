// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import { MemoryRouter } from "react-router-dom";
import FillSlotDialog from "../FillSlotDialog";
import { GET_MY_FILMSIM_DRAFTS } from "@/features/loadouts/graphql/loadouts";
import { GET_USER_LISTS } from "@/features/lists/graphql/lists";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));

const mocks = [
  {
    request: { query: GET_USER_LISTS, variables: { userId: "u1" } },
    result: { data: { getUserLists: [] } },
  },
  {
    request: { query: GET_MY_FILMSIM_DRAFTS, variables: { userId: "u1" } },
    result: {
      data: {
        getUser: {
          id: "u1",
          filmSims: [
            { id: "d1", name: "Kodak Tri-X 400", slug: "tri-x", isPublic: false, sampleImages: [] },
            { id: "p1", name: "Published One", slug: "pub", isPublic: true, sampleImages: [] },
          ],
        },
      },
    },
  },
];

afterEach(cleanup);

describe("FillSlotDialog", () => {
  it("offers your drafts and a new recipe for the bank", async () => {
    const onPick = vi.fn();
    render(
      <MockedProvider addTypename={false} mocks={mocks}>
        <MemoryRouter>
          <FillSlotDialog open loadoutId="L1" slotIndex={0} onClose={() => {}} onPick={onPick} />
        </MemoryRouter>
      </MockedProvider>
    );

    expect(await screen.findByText("Your drafts")).toBeTruthy();
    expect(screen.queryByText("Published One")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Fill slot with Kodak Tri-X 400" }));
    expect(onPick).toHaveBeenCalledWith({ id: "d1", name: "Kodak Tri-X 400" });

    const link = screen.getByRole("link", { name: /New recipe for C1/ });
    expect(link.getAttribute("href")).toBe("/upload/filmsim?loadout=L1&slot=0");
  });
});
