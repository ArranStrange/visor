// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, cleanup, fireEvent, act, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import ScrollManager from "../ScrollManager";

// jsdom has no layout, so give the page a height and track scrollTo.
let pageHeight = 5000;
const scrollTo = vi.fn((_x: number, y: number) => {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
});

const Nav = ({ to, label }: { to: string | number; label: string }) => {
  const navigate = useNavigate();
  return (
    <button onClick={() => (typeof to === "number" ? navigate(to) : navigate(to))}>
      {label}
    </button>
  );
};

const app = (
  <MemoryRouter initialEntries={["/"]}>
    <ScrollManager />
    <Routes>
      <Route path="/" element={<Nav to="/preset/a" label="open" />} />
      <Route path="/preset/:slug" element={<Nav to={-1} label="back" />} />
    </Routes>
  </MemoryRouter>
);

const scrollUserTo = (y: number) =>
  act(() => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    window.dispatchEvent(new Event("scroll"));
  });

beforeEach(() => {
  sessionStorage.clear();
  pageHeight = 5000;
  Object.defineProperty(document.documentElement, "scrollHeight", {
    get: () => pageHeight,
    configurable: true,
  });
  Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  scrollTo.mockClear();
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    return setTimeout(() => cb(performance.now()), 0) as unknown as number;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ScrollManager", () => {
  it("opens a new page at the top and goes back to the same spot", async () => {
    render(app);
    await scrollUserTo(2400);

    fireEvent.click(screen.getByText("open"));
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);

    fireEvent.click(screen.getByText("back"));
    expect(scrollTo).toHaveBeenLastCalledWith(0, 2400);
  });

  it("waits for the page to grow tall enough before settling", async () => {
    render(app);
    await scrollUserTo(3000);
    fireEvent.click(screen.getByText("open"));

    // Coming back, the page hasn't loaded its content yet.
    pageHeight = 1200;
    fireEvent.click(screen.getByText("back"));
    expect(scrollTo).toHaveBeenLastCalledWith(0, 400);

    pageHeight = 5000;
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(scrollTo).toHaveBeenLastCalledWith(0, 3000);
  });
});

describe("ScrollManager without scroll events", () => {
  it("still saves the spot you tapped from", () => {
    render(app);
    // The page moved but no scroll event arrived (a held-back event, say).
    Object.defineProperty(window, "scrollY", { value: 1500, configurable: true });

    fireEvent.click(screen.getByText("open"));
    fireEvent.click(screen.getByText("back"));
    expect(scrollTo).toHaveBeenLastCalledWith(0, 1500);
  });
});

describe("ScrollManager and the person scrolling", () => {
  it("stops holding the spot once you scroll yourself", async () => {
    render(app);
    await scrollUserTo(3000);
    fireEvent.click(screen.getByText("open"));
    fireEvent.click(screen.getByText("back"));
    expect(scrollTo).toHaveBeenLastCalledWith(0, 3000);

    // You scroll up while the page is still loading in.
    fireEvent.touchStart(window);
    Object.defineProperty(window, "scrollY", { value: 900, configurable: true });
    scrollTo.mockClear();
    pageHeight = 6000;
    await act(() => new Promise((r) => setTimeout(r, 30)));

    expect(scrollTo).not.toHaveBeenCalled();
  });
});
