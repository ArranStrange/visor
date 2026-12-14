// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import DraftBanner, { type DraftCheck } from "../DraftBanner";
import {
  UPDATE_FILMSIM,
  SET_FILMSIM_PREVIEW_LINK,
} from "@/features/film-sims/graphql/filmSims";

const ID = "656f00000000000000000001";
const publish = {
  request: { query: UPDATE_FILMSIM, variables: { id: ID, input: { isPublic: true } } },
  result: { data: { updateFilmSim: null } },
};
const share = {
  request: { query: SET_FILMSIM_PREVIEW_LINK, variables: { id: ID, enabled: true } },
  result: { data: { setFilmSimPreviewLink: { id: ID, previewToken: "tok" } } },
};

const allDone: DraftCheck[] = [
  { label: "A photo", done: true },
  { label: "Tags", done: true },
];
const noPhoto: DraftCheck[] = [
  { label: "A photo", done: false },
  { label: "Tags", done: false },
];

const renderBanner = (
  checks: DraftCheck[],
  mocks: unknown[],
  props: { previewToken?: string | null; onChanged?: () => void } = {}
) =>
  render(
    <MockedProvider addTypename={false} mocks={mocks as never}>
      <DraftBanner kind="filmsim" id={ID} slug="tri-x" checks={checks} {...props} />
    </MockedProvider>
  );

afterEach(cleanup);

describe("DraftBanner", () => {
  it("publishes straight away when nothing is missing", async () => {
    const onChanged = vi.fn();
    renderBanner(allDone, [publish], { onChanged });
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("asks first when something is missing", async () => {
    const onChanged = vi.fn();
    renderBanner(noPhoto, [publish], { onChanged });
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(screen.getByText(/Publish without a photo and tags\?/)).toBeTruthy();
    expect(onChanged).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Publish anyway" }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("can back out of publishing", () => {
    renderBanner(noPhoto, []);
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    fireEvent.click(screen.getByRole("button", { name: "Not yet" }));
    expect(screen.getByRole("button", { name: "Publish" })).toBeTruthy();
  });

  it("turns on a preview link, and shows it once there is one", async () => {
    const onChanged = vi.fn();
    renderBanner(allDone, [share], { onChanged });
    fireEvent.click(screen.getByRole("button", { name: "Share a preview" }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());

    cleanup();
    renderBanner(allDone, [], { previewToken: "tok" });
    expect(screen.getByRole("button", { name: "Copy preview link" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Turn off link" })).toBeTruthy();
    expect(screen.getByText(/Anyone with the link can view this draft/)).toBeTruthy();
  });
});
