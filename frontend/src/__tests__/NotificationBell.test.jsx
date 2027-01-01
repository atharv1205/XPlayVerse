import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { act } from "react";
import { vi } from "vitest";
import api from "../api";
import socket from "../socket";
import useNotifications from "../useNotifications";
import NotificationBell from "../components/NotificationBell";

vi.mock("../api", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("../socket", () => ({ default: { on: vi.fn(), off: vi.fn() } }));

const item = (id, text, read) => ({ _id: id, text, read, link: "/squads/s1", createdAt: new Date().toISOString() });
const Bell = () => <NotificationBell {...useNotifications("me")} />;

test("counts stored and live notifications, and opening the list marks them read", async () => {
  api.get.mockResolvedValue({ data: { items: [item("1", "Ana joined", false), item("0", "Old news", true)], unread: 1 } });
  api.post.mockResolvedValue({});
  render(<MemoryRouter><Bell /></MemoryRouter>);
  await screen.findByRole("button", { name: "Notifications, 1 new" });

  const onNotify = socket.on.mock.calls.find(([event]) => event === "notify")[1];
  act(() => onNotify(item("2", "Ranked starts in 30 minutes", false)));
  fireEvent.click(screen.getByRole("button", { name: "Notifications, 2 new" }));

  expect(screen.getAllByRole("menuitem").map((el) => el.textContent)[0]).toMatch(/Ranked starts in 30 minutes/);
  expect(screen.getByText("Ana joined").closest("a")).toHaveAttribute("href", "/squads/s1");
  expect(api.post).toHaveBeenCalledWith("/notifications/read");
  expect(screen.getByRole("button", { name: "Notifications", hidden: true })).toBeInTheDocument();
});
