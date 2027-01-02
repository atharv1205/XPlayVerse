import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Box, Button, Chip, List, ListItemButton, ListItemText, Skeleton, TextField, Typography } from "@mui/material";
import api, { errorText } from "../../api";
import useChat from "../../useChat";
import { useAuth } from "../../auth";
import { seen } from "../../seen";
import { useToast } from "../../toast";
import TwoPane from "../../components/TwoPane";
import EmptyState from "../../components/EmptyState";
import ChatPanel from "../../components/ChatPanel";

// Keyed by room, so the draft and suggestions reset and a late suggestion is dropped.
const RoomChat = ({ room }) => {
  const { user } = useAuth();
  const toast = useToast();
  const { messages, send } = useChat({ room });
  const [draft, setDraft] = useState("");
  const [replies, setReplies] = useState([]);
  const [thinking, setThinking] = useState(false);
  const last = messages.findLast((m) => (m.userId || m.sender)?._id !== user._id);

  const suggest = async () => {
    setThinking(true);
    try {
      const { data } = await api.post("/ai/smart-reply", { message: last.content });
      setReplies(data);
      if (!data.length) toast("No suggestions this time.", "info");
    } catch (err) {
      toast(errorText(err, "Could not suggest replies."), "error");
    } finally {
      setThinking(false);
    }
  };

  return (
    <>
      <Typography variant="h3" component="h2" sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: "divider", overflowWrap: "anywhere" }}>{room}</Typography>
      <ChatPanel messages={messages} draft={draft} setDraft={setDraft} onSend={(content) => { send(content); setReplies([]); }}>
        {last && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, px: 1.5, pb: 1, maxHeight: 120, overflowY: "auto" }}>
            <Button size="small" onClick={suggest} disabled={thinking}>{thinking ? "Thinking" : "Suggest replies"}</Button>
            {replies.map((reply) => (
              <Chip key={reply} label={reply} variant="outlined" onClick={() => setDraft(reply)} sx={{ height: "auto", py: 0.75, "& .MuiChip-label": { whiteSpace: "normal" } }} />
            ))}
          </Box>
        )}
      </ChatPanel>
    </>
  );
};

const Rooms = () => {
  const [params, setParams] = useSearchParams();
  const selected = params.get("room") || "";
  const [rooms, setRooms] = useState(() => seen.get("/rooms"));
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api.get("/rooms", { signal: controller.signal })
      .then(({ data }) => {
        seen.set("/rooms", data);
        setRooms(data);
      })
      .catch((err) => !controller.signal.aborted && setError(errorText(err, "Could not load rooms.")));
    return () => controller.abort();
  }, [attempt]);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    setCreateError("");
    try {
      const { data } = await api.post("/rooms", { name: name.trim() });
      setRooms((prev) => [...prev, data]);
      setName("");
      setParams({ room: data.name });
    } catch (err) {
      setCreateError(errorText(err, "Could not create the room."));
    } finally {
      setCreating(false);
    }
  };

  const exists = rooms?.some((r) => r.name === selected);

  const list = (
    <>
      <Box component="form" onSubmit={create} sx={{ display: "flex", gap: 1, p: 1.5, alignItems: "flex-start", borderBottom: 1, borderColor: "divider" }}>
        <TextField label="New room name" value={name} onChange={(e) => { setName(e.target.value); setCreateError(""); }} error={Boolean(createError)} helperText={createError} />
        <Button type="submit" variant="contained" disabled={!rooms || !name.trim() || creating}>Create</Button>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        {error ? (
          <Box sx={{ p: 1.5 }}>
            <EmptyState title={error}><Button variant="outlined" onClick={() => setAttempt(attempt + 1)}>Try again</Button></EmptyState>
          </Box>
        ) : !rooms ? (
          <Box sx={{ px: 1.5 }}>{[1, 2, 3].map((n) => <Skeleton key={n} height={44} />)}</Box>
        ) : rooms.length === 0 ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>No rooms yet. Create the first one above.</Typography>
        ) : (
          <List aria-label="Rooms">
            {rooms.map((r) => (
              <ListItemButton key={r._id} component={Link} to={`?room=${encodeURIComponent(r.name)}`} selected={r.name === selected} aria-current={r.name === selected ? "page" : undefined}>
                <ListItemText primary={r.name} sx={{ overflowWrap: "anywhere" }} />
              </ListItemButton>
            ))}
          </List>
        )}
      </Box>
    </>
  );

  return (
    <TwoPane title="Rooms" text="Public chat rooms anyone can join." open={Boolean(selected)} backTo="/rooms" backLabel="All rooms" list={list}>
      {exists ? (
        <RoomChat key={selected} room={selected} />
      ) : (
        <Box sx={{ m: "auto", p: 2 }}>
          {selected && rooms ? (
            <EmptyState title="That room does not exist"><Button variant="outlined" component={Link} to="/rooms">See all rooms</Button></EmptyState>
          ) : (
            <Typography color="text.secondary">{selected ? (error || "Loading room") : "Pick a room to start talking."}</Typography>
          )}
        </Box>
      )}
    </TwoPane>
  );
};

export default Rooms;
