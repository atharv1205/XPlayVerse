import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import Home from "../pages/Home/Home";
import { useAuth } from "../auth";

vi.mock("../auth", () => ({ useAuth: vi.fn() }));

const show = (user) => {
  useAuth.mockReturnValue({ user });
  render(<MemoryRouter><Home /></MemoryRouter>);
};

test("a visitor is sent to sign up", () => {
  show(null);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Never queue alone again");
  expect(screen.getByRole("link", { name: "Create your account" })).toHaveAttribute("href", "/signup");
  expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
  expect(screen.getByRole("link", { name: "Privacy policy" })).toHaveAttribute("href", "/privacy");
  expect(screen.getByRole("link", { name: "Atharva Dudhe" })).toHaveAttribute("href", "https://github.com/atharv1205");
});

test("a signed-in player is sent to the squads", () => {
  show({ _id: "1" });
  expect(screen.getByRole("link", { name: "Find your squad" })).toHaveAttribute("href", "/squads");
});
