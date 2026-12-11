// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import FillSlotDialog from "../FillSlotDialog";
import { GET_USER_LISTS } from "@/features/lists/graphql/lists";
import { MY_FILM_SIM_DRAFTS } from "@/features/film-sims/graphql/filmSims";

const USER_ID = "656f00000000000000000001";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: { id: USER_ID, username: "arran" } }),
}));

const listsMock = (lists: object[] = []) => ({
  request: { query: GET_USER_LISTS, variables: { userId: USER_ID } },
  result: { data: { getUserLists: lists } },
});

const draftsMock = (drafts: object[]) => ({
  request: { query: MY_FILM_SIM_DRAFTS },
  result: { data: { myFilmSimDrafts: drafts } },
});

const draft = {
  __typename: "FilmSim",
  id: "656f00000000000000000002",
  name: "Unshot Portra",
  slug: "unshot-portra",
  sampleImages: [],
};

const renderDialog = (mocks: object[], onPick = vi.fn()) => {
  render(
    <MockedProvider mocks={mocks as never[]}>
      <FillSlotDialog open slotIndex={0} onClose={() => {}} onPick={onPick} />
    </MockedProvider>
  );
  return onPick;
};

afterEach(cleanup);

describe("FillSlotDialog drafts", () => {
  it("offers the user's drafts, so they can fill a slot without publishing", async () => {
    const onPick = renderDialog([listsMock(), draftsMock([draft])]);

    expect(await screen.findByText("Your drafts")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fill slot with Unshot Portra" }));
    expect(onPick).toHaveBeenCalledWith({ id: draft.id, name: draft.name });
  });

  it("shows the empty state when there are no lists and no drafts", async () => {
    renderDialog([listsMock(), draftsMock([])]);
    expect(await screen.findByText(/you have no drafts/)).toBeTruthy();
  });
});
