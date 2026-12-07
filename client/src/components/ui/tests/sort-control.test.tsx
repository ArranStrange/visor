// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { ContentTypeProvider } from "@/context/ContentTypeFilter";
import { ShuffleProvider } from "@/context/ShuffleContext";
import SortControl from "../SortControl";

const renderControl = () =>
  render(
    <ContentTypeProvider>
      <ShuffleProvider>
        <SortControl />
      </ShuffleProvider>
    </ContentTypeProvider>
  );

const openMenu = () => fireEvent.mouseDown(screen.getByRole("combobox"));

describe("SortControl", () => {
  afterEach(cleanup);

  it("offers shuffle and the four orders, labelled Popular rather than Trending", () => {
    // Ratified as Q3: the score behind POPULAR has no time decay, so a
    // "Trending" label would promise recency the server does not provide.
    renderControl();
    openMenu();

    const labels = screen
      .getAllByRole("option")
      .map((option) => option.textContent);

    expect(labels).toEqual([
      "Shuffled",
      "Newest",
      "Popular",
      "Most downloaded",
      "Most saved",
    ]);
    expect(labels).not.toContain("Trending");
  });

  it("says Shuffled while the grid starts shuffled, not Newest", () => {
    renderControl();
    expect(screen.getByRole("combobox").textContent).toBe("Shuffled");
  });

  it("choosing Shuffled again turns shuffle back on", () => {
    renderControl();
    openMenu();
    fireEvent.click(screen.getByRole("option", { name: "Newest" }));
    expect(screen.getByRole("combobox").textContent).toBe("Newest");

    openMenu();
    fireEvent.click(screen.getByRole("option", { name: "Shuffled" }));
    expect(screen.getByRole("combobox").textContent).toBe("Shuffled");
  });

  it("selecting an order updates the control", () => {
    renderControl();
    openMenu();

    fireEvent.click(screen.getByRole("option", { name: "Most downloaded" }));

    expect(screen.getByRole("combobox").textContent).toBe("Most downloaded");
  });
});
