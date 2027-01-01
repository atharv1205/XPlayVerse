import { useCallback, useEffect, useState } from "react";
import api from "./api";
import socket from "./socket";

const empty = { items: [], unread: 0 };

// The signed-in player's notifications, kept up to date while the page is open.
const useNotifications = (userId) => {
  const [state, setState] = useState(empty);

  useEffect(() => {
    setState(empty);
    if (!userId) return;

    let left = false;
    const load = () =>
      api.get("/notifications").then(({ data }) => !left && setState(data)).catch(() => {}); // the next connect tries again
    const onNotify = (item) => setState((s) => ({ items: [item, ...s.items].slice(0, 30), unread: s.unread + 1 }));

    load();
    socket.on("connect", load); // catches up on what was missed while offline
    socket.on("notify", onNotify);
    return () => {
      left = true;
      socket.off("connect", load);
      socket.off("notify", onNotify);
    };
  }, [userId]);

  // Items keep their "new" look until the next load, so the player can see what was new.
  const markRead = useCallback(() => {
    setState((s) => ({ ...s, unread: 0 }));
    api.post("/notifications/read").catch(() => {});
  }, []);

  return { ...state, markRead };
};

export default useNotifications;
