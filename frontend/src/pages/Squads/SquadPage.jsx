import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Box, Button, Paper, Typography } from "@mui/material";
import IosShareIcon from "@mui/icons-material/IosShare";
import api, { errorText } from "../../api";
import socket from "../../socket";
import { useAuth } from "../../auth";
import { useToast } from "../../toast";
import useChat from "../../useChat";
import { capital, startLabel } from "../../format";
import ChatPanel from "../../components/ChatPanel";
import EmptyState from "../../components/EmptyState";
import GameCover from "../../components/GameCover";
import Loading from "../../components/Loading";
import PlayerName from "../../components/PlayerName";
import SeatRow from "../../components/SeatRow";
import { seatText } from "../../components/SquadCard";
import RateSquad from "./RateSquad";

export const recordText = (stats) => {
  if (!stats?.squadsPlayed) return "New player";
  const played = `${stats.squadsPlayed} squad${stats.squadsPlayed === 1 ? "" : "s"}`;
  return stats.showUpRate === null ? played : `${played}, shows up ${stats.showUpRate}%`;
};

const SquadChat = ({ id }) => {
  const { messages, send } = useChat({ room: `squad:${id}` });
  return <ChatPanel messages={messages} onSend={send} emptyText="Say hi and agree on a plan." />;
};

const SquadPage = () => {
  const { id } = useParams();
  const { state: fromCard } = useLocation(); // the squad as its card showed it, until the fresh one arrives
  const { user } = useAuth();
  const toast = useToast();
  const [squad, setSquad] = useState(fromCard);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/squads/${id}`);
      setSquad(data);
      setError("");
    } catch (err) {
      setError(errorText(err, "Could not load this squad."));
    }
  }, [id]);

  useEffect(() => {
    setSquad(fromCard);
    load();
    const onChange = (changed) => changed._id === id && load();
    socket.on("squad_updated", onChange);
    return () => socket.off("squad_updated", onChange);
  }, [id, fromCard, load, user?._id]);

  if (error && !squad) {
    return <EmptyState title={error}><Button variant="contained" component={Link} to="/squads">See open squads</Button></EmptyState>;
  }
  if (!squad) return <Loading label="Loading squad" />;

  const isMember = squad.members.some((m) => m?._id === user?._id) && Boolean(user);
  const isHost = Boolean(user) && squad.host?._id === user._id;
  const active = squad.status === "open" && !squad.isOver;
  const started = new Date(squad.startsAt) <= new Date();

  const act = async (action, body, done) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/squads/${id}/${action}`, body);
      setSquad(data);
      if (done) toast(done);
    } catch (err) {
      toast(errorText(err), "error");
      load();
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    const data = { title: squad.title, text: `${squad.game.name}: ${squad.title}`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        toast("Link copied. Anyone can open it, even without an account.");
      }
    } catch (err) {
      if (err.name !== "AbortError") toast("Could not copy the link. Copy it from the address bar.", "error");
    }
  };

  const postToFeed = async () => {
    setBusy(true);
    try {
      await api.post("/posts", { caption: squad.title, squadId: id });
      toast("Posted to the feed", "success", "/feeds");
    } catch (err) {
      toast(errorText(err, "Could not post to the feed."), "error");
    } finally {
      setBusy(false);
    }
  };

  const facts = [
    ["Starts", startLabel(squad.startsAt)],
    ["Region", squad.region],
    ["Platform", squad.platform],
    ["Playstyle", capital(squad.playstyle)],
    ["Skill", capital(squad.skill)],
    ["Mic", squad.mic ? "Needed" : "Optional"],
  ];

  return (
    <Box className="rise" sx={{ display: "grid", gap: 3, alignItems: "start", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 380px" } }}>
      <Box>
        <Box sx={{ height: { xs: 130, md: 190 }, borderRadius: 1, overflow: "hidden", mb: 3 }}>
          <GameCover name={squad.game.name} image={squad.game.image} />
        </Box>
        <Typography color="text.secondary">{squad.game.name}</Typography>
        <Typography variant="h2" component="h1" sx={{ overflowWrap: "anywhere" }}>{squad.title}</Typography>
        {squad.description && <Typography sx={{ mt: 1.5, maxWidth: "65ch", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{squad.description}</Typography>}

        <Box component="dl" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(3, 1fr)" }, gap: 2, my: 3 }}>
          {facts.map(([label, value]) => (
            <Box key={label}>
              <Typography component="dt" color="text.secondary" sx={{ fontSize: "0.85rem" }}>{label}</Typography>
              <Typography component="dd" sx={{ m: 0, fontWeight: 600 }}>{value}</Typography>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, mb: 2 }}>
          <SeatRow squad={squad} size={48} />
          <Typography aria-live="polite" sx={{ fontWeight: 600, color: active && !squad.isFull ? "seat.main" : "text.secondary" }}>{seatText(squad)}</Typography>
        </Box>

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mb: 4 }}>
          {!user && active && !squad.isFull && (
            <Button variant="contained" color="seat" size="large" component={Link} to={`/login?next=/squads/${id}`}>Log in to join</Button>
          )}
          {user && !isMember && active && !squad.isFull && (
            <Button variant="contained" color="seat" size="large" loading={busy} onClick={() => act("join", {}, "You are in. Say hi in the chat.")}>Take a seat</Button>
          )}
          <Button variant="outlined" startIcon={<IosShareIcon />} onClick={share}>Share link</Button>
          {isMember && active && <Button variant="outlined" disabled={busy} onClick={postToFeed}>Post to feed</Button>}
          {isHost && active && <Button color="error" disabled={busy} onClick={() => act("close", {}, "Squad closed")}>Close squad</Button>}
          {isMember && !isHost && active && !started && <Button color="error" disabled={busy} onClick={() => act("leave", {}, "You left the squad")}>Leave</Button>}
        </Box>

        {squad.match && !isMember && (
          <Paper variant="outlined" sx={{ p: 2, mb: 4 }}>
            <Typography variant="h3" component="h2" color="primary.light">{squad.match.score}% match for you</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>{squad.match.reasons.join(". ") || "This squad is quite different from your profile."}</Typography>
          </Paper>
        )}

        <Typography variant="h3" component="h2" sx={{ mb: 1 }}>Players</Typography>
        {squad.members.map((m, i) => (
          <Box key={m?._id || i} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, py: 1.5, borderTop: 1, borderColor: "divider" }}>
            <PlayerName user={m} size={40}>
              <Typography color="text.secondary" sx={{ fontSize: "0.9rem" }}>
                {m?._id && m._id === squad.host?._id ? "Host. " : ""}{recordText(m?.stats)}
              </Typography>
            </PlayerName>
            {isHost && active && !started && m && m._id !== user._id && (
              <Button size="small" color="error" disabled={busy} onClick={() => act("remove", { userId: m._id }, `@${m.username} was removed`)}>Remove</Button>
            )}
          </Box>
        ))}
      </Box>

      <Box sx={{ display: "grid", gap: 3, position: { lg: "sticky" }, top: 32 }}>
        {isMember && started && squad.members.length > 1 && <RateSquad squad={squad} meId={user._id} />}
        <Paper variant="outlined" sx={{ height: { xs: 420, lg: 520 }, display: "flex", flexDirection: "column" }}>
          <Typography variant="h3" component="h2" sx={{ p: 2, borderBottom: 1, borderColor: "divider" }}>Squad chat</Typography>
          {isMember ? <SquadChat id={id} /> : (
            <Typography color="text.secondary" sx={{ m: "auto", p: 3, textAlign: "center" }}>Only the squad can read this chat. Take a seat to join in.</Typography>
          )}
        </Paper>
      </Box>
    </Box>
  );
};

export default SquadPage;
