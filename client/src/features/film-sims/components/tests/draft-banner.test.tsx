// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import DraftBanner from "../DraftBanner";
import { UPDATE_FILMSIM } from "../../graphql/filmSims";

const ID = "656f00000000000000000001";
const request = {
  query: UPDATE_FILMSIM,
  variables: { id: ID, input: { isPublic: true } },
};

afterEach(cleanup);

describe("DraftBanner", () => {
  it("publishes the draft and tells the page to re-read", async () => {
    const onPublished = vi.fn();
    render(
      <MockedProvider
        addTypename={false}
        mocks={[{ request, result: { data: { updateFilmSim: null } } }]}
      >
        <DraftBanner filmSimId={ID} onPublished={onPublished} />
      </MockedProvider>
    );

    expect(screen.getByText(/only you can see this recipe/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => expect(onPublished).toHaveBeenCalled());
  });

  it("says so when publishing fails", async () => {
    render(
      <MockedProvider
        addTypename={false}
        mocks={[{ request, error: new Error("nope") }]}
      >
        <DraftBanner filmSimId={ID} />
      </MockedProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByText(/couldn't be published/)).toBeTruthy();
  });
});
