import { useEffect, useRef, useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import PlayerName from "./PlayerName";
import { timeLabel } from "../format";

// Message list plus composer, used by squad chat, rooms and direct messages.
// draft/setDraft are optional: pass them when something else (smart replies) fills the box.
const ChatPanel = ({ messages, onSend, emptyText = "No messages yet. Say hi.", draft: outerDraft, setDraft: setOuterDraft, children }) => {
  const [innerDraft, setInnerDraft] = useState("");
  const draft = outerDraft ?? innerDraft;
  const setDraft = setOuterDraft ?? setInnerDraft;
  const list = useRef(null);

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);

  const submit = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSend(draft.trim());
    setDraft("");
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1 }}>
      <Box ref={list} role="log" aria-live="polite" aria-label="Messages" tabIndex={0} sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
        {messages.length === 0 && <Typography color="text.secondary" sx={{ m: "auto" }}>{emptyText}</Typography>}
        {messages.map((m) => (
          <Box key={m._id} className="rise">
            <PlayerName user={m.userId || m.sender} size={30}>
              <Typography component="span" color="text.secondary" sx={{ fontSize: "0.8rem" }}>{m.createdAt ? timeLabel(m.createdAt) : m.time}</Typography>
            </PlayerName>
            <Typography sx={{ ml: "42px", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.content}</Typography>
          </Box>
        ))}
      </Box>
      {children}
      <Box component="form" onSubmit={submit} sx={{ display: "flex", gap: 1, p: 1.5, borderTop: 1, borderColor: "divider" }}>
        <TextField placeholder="Write a message" value={draft} onChange={(e) => setDraft(e.target.value)} slotProps={{ htmlInput: { maxLength: 1000, "aria-label": "Message" } }} />
        <Button type="submit" variant="contained" aria-label="Send message" disabled={!draft.trim()} sx={{ minWidth: 48, px: 1.5 }}><SendIcon fontSize="small" /></Button>
      </Box>
    </Box>
  );
};

export default ChatPanel;
