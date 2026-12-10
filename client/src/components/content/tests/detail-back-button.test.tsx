// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import DetailBackButton from "../DetailBackButton";

const Home = () => {
  const navigate = useNavigate();
  return (
    <div>
      home
      <button onClick={() => navigate("/search")}>search</button>
    </div>
  );
};
const Search = () => {
  const navigate = useNavigate();
  return (
    <div>
      search page
      <button onClick={() => navigate("/preset/a")}>open</button>
    </div>
  );
};

const routes = (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/search" element={<Search />} />
    <Route path="/preset/:slug" element={<DetailBackButton />} />
  </Routes>
);

afterEach(cleanup);

describe("DetailBackButton", () => {
  it("goes back to where you came from inside the app", () => {
    render(<MemoryRouter initialEntries={["/"]}>{routes}</MemoryRouter>);
    fireEvent.click(screen.getByText("search"));
    fireEvent.click(screen.getByText("open"));

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("search page")).toBeTruthy();
  });

  it("goes home when the page was opened straight from a link", () => {
    render(<MemoryRouter initialEntries={["/preset/a"]}>{routes}</MemoryRouter>);

    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByText("home")).toBeTruthy();
  });
});
