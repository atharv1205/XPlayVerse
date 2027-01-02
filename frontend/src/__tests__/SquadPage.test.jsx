import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@mui/material";
import { beforeEach, vi } from "vitest";
import theme from "../theme";
import api from "../api";
import { useAuth } from "../auth";
import SquadPage from "../pages/Squads/SquadPage";

vi.mock("../auth", () => ({ useAuth: vi.fn() }));
vi.mock("../api", () => ({ default: { get: vi.fn(), post: vi.fn() }, errorText: (e, t) => t }));
vi.mock("../socket", () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn(), connected: false } }));

const stats = { squadsPlayed: 4, showUpRate: 100, playAgain: 2 };
const host = { _id: "h", username: "mira", stats };
const squad = {
  _id: "s1", host, members: [host], size: 3, status: "open", isFull: false, isOver: false, match: null,
  game: { name: "Valorant", image: "" }, title: "Ranked tonight", description: "", region: "India", platform: "PC",
  playstyle: "casual", skill: "any", mic: false, startsAt: new Date(Date.now() + 3600000).toISOString(),
};

const open = async (user, data = squad) => {
  useAuth.mockReturnValue({ user });
  api.get.mockResolvedValue({ data });
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={["/squads/s1"]}>
        <Routes><Route path="/squads/:id" element={<SquadPage />} /></Routes>
      </MemoryRouter>
    </ThemeProvider>
  );
  await screen.findByRole("heading", { name: "Ranked tonight" });
};

beforeEach(() => vi.clearAllMocks());

test("a visitor sees the squad and is asked to log in, not shown the chat", async () => {
  await open(null);
  expect(screen.getByText("2 seats open")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Log in to join" })).toHaveAttribute("href", "/login?next=/squads/s1");
  expect(screen.queryByLabelText("Message")).not.toBeInTheDocument();
});

test("taking a seat opens the squad chat", async () => {
  const me = { _id: "me", username: "rook", stats };
  await open(me);
  api.post.mockResolvedValue({ data: { ...squad, members: [host, me] } });
  fireEvent.click(screen.getByRole("button", { name: "Take a seat" }));
  expect(await screen.findByLabelText("Message")).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith("/squads/s1/join", {});
});

test("a full squad offers no seat", async () => {
  await open({ _id: "me" }, { ...squad, isFull: true, size: 1 });
  expect(screen.getByText("Full")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Take a seat" })).not.toBeInTheDocument();
});

test("a squad opened from its card shows before the server answers", async () => {
  useAuth.mockReturnValue({ user: null });
  api.get.mockReturnValue(new Promise(() => {}));
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[{ pathname: "/squads/s1", state: squad }]}>
        <Routes><Route path="/squads/:id" element={<SquadPage />} /></Routes>
      </MemoryRouter>
    </ThemeProvider>
  );
  expect(screen.getByRole("heading", { name: "Ranked tonight" })).toBeInTheDocument();
});
