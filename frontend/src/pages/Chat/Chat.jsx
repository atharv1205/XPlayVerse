import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Box, Button, List, ListItemAvatar, ListItemButton, ListItemText, Skeleton, TextField, Typography } from "@mui/material";
import VerifiedIcon from "@mui/icons-material/Verified";
import api, { errorText } from "../../api";
import socket from "../../socket";
import useChat from "../../useChat";
import { useAuth } from "../../auth";
import EmptyState from "../../components/EmptyState";
import PlayerAvatar from "../../components/PlayerAvatar";
import PlayerName from "../../components/PlayerName";
import ChatPanel from "../../components/ChatPanel";
import Loading from "../../components/Loading";
import TwoPane from "../../components/TwoPane";

const Conversation = ({ them }) => {
  const { user } = useAuth();
  const { messages, send } = useChat({ userId: them._id, roomId: [user._id, them._id].sort().join("_") });

  return (
    <>
      <Box sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: "divider" }}><PlayerName user={them} /></Box>
      <ChatPanel messages={messages} onSend={send} />
    </>
  );
};

// Keyed by player id, so another player's details and draft never carry over.
const DirectChat = ({ userId }) => {
  const [them, setThem] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api.get(`/users/${encodeURIComponent(userId)}`, { signal: controller.signal })
      .then(({ data }) => setThem(data))
      .catch((err) => !controller.signal.aborted && setError(errorText(err, "Could not load this player.")));
    return () => controller.abort();
  }, [userId, attempt]);

  if (error) {
    return (
      <Box sx={{ m: "auto", p: 2 }}>
        <EmptyState title={error}>
          <Button variant="outlined" onClick={() => setAttempt(attempt + 1)}>Try again</Button>
          <Button component={Link} to="/chat">Pick someone else</Button>
        </EmptyState>
      </Box>
    );
  }
  return them ? <Conversation them={them} /> : <Loading />;
};

const Chat = () => {
  const { user } = useAuth();
  const { userId } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Without a search this lists your conversations; if there are none yet, it suggests players.
  useEffect(() => {
    const controller = new AbortController();
    const get = (path, params) => api.get(path, { params, signal: controller.signal }).then(({ data }) => data);
    const term = search.trim();
    setError("");

    const load = async () => {
      try {
        const chats = term ? [] : await get("/chats");
        setPlayers(chats.length ? chats.map((c) => ({ ...c.user, lastMessage: c.lastMessage.content })) : await get("/users", { search: term }));
      } catch (err) {
        if (!controller.signal.aborted) setError(errorText(err, "Could not load players."));
      }
    };
    const timer = setTimeout(load, term ? 300 : 0);
    if (!term) socket.on("receive_private_message", load);
    return () => {
      clearTimeout(timer);
      controller.abort();
      socket.off("receive_private_message", load);
    };
  }, [search, attempt]);

  const list = (
    <>
      <Box sx={{ p: 1.5, borderBottom: 1, borderColor: "divider" }}>
        <TextField type="search" label="Search players" value={search} onChange={(e) => setSearch(e.target.value)} />
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        {error ? (
          <Box sx={{ p: 1.5 }}>
            <EmptyState title={error}><Button variant="outlined" onClick={() => setAttempt(attempt + 1)}>Try again</Button></EmptyState>
          </Box>
        ) : !players ? (
          <Box sx={{ px: 1.5 }}>{[1, 2, 3].map((n) => <Skeleton key={n} height={52} />)}</Box>
        ) : players.length === 0 ? (
          <Box sx={{ p: 2 }}>
            <Typography color="text.secondary">No players found.</Typography>
            {search && <Button onClick={() => setSearch("")} sx={{ px: 0 }}>Clear search</Button>}
          </Box>
        ) : (
          <List aria-label="Players">
            {players.map((p) => (
              <ListItemButton key={p._id} selected={p._id === userId} aria-current={p._id === userId ? "page" : undefined} onClick={() => navigate(`/chat/${p._id}`)}>
                <ListItemAvatar>
                  <PlayerAvatar user={p} size={40} />
                </ListItemAvatar>
                <ListItemText primary={`@${p.username}`} secondary={p.lastMessage || p.name} slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }} />
                {p.isVerified && <VerifiedIcon titleAccess="Verified" sx={{ fontSize: 16, color: "verified.main" }} />}
              </ListItemButton>
            ))}
          </List>
        )}
      </Box>
    </>
  );

  return (
    <TwoPane title="Chat" text="Direct messages with other players." open={Boolean(userId)} backTo="/chat" backLabel="All players" list={list}>
      {userId && userId !== user._id ? (
        <DirectChat key={userId} userId={userId} />
      ) : (
        <Typography color="text.secondary" sx={{ m: "auto", p: 2, textAlign: "center" }}>
          {userId ? "That is you. Pick another player to message." : "Pick a player to start a conversation."}
        </Typography>
      )}
    </TwoPane>
  );
};

export default Chat;
