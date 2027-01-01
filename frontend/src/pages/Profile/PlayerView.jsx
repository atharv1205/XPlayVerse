import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Paper, Typography } from "@mui/material";
import api, { errorText } from "../../api";
import { useToast } from "../../toast";
import { capital, timeLabel } from "../../format";
import EmptyState from "../../components/EmptyState";
import Loading from "../../components/Loading";
import Markdown from "../../components/Markdown";
import PlayerName from "../../components/PlayerName";
import { recordText } from "../Squads/SquadPage";

const Posts = ({ userId, own }) => {
  const toast = useToast();
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState("");
  const [doomed, setDoomed] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get(`/posts/user/${userId}`);
      setPosts(data);
    } catch (err) {
      setError(errorText(err, "Could not load posts."));
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/posts/${doomed}`);
      setPosts((list) => list.filter((p) => p._id !== doomed));
      toast("Post deleted");
      setDoomed(null);
    } catch (err) {
      toast(errorText(err, "Could not delete the post."), "error");
    } finally {
      setBusy(false);
    }
  };

  if (error) return <EmptyState title={error}><Button variant="outlined" onClick={load}>Try again</Button></EmptyState>;
  if (!posts) return <Loading label="Loading posts" />;
  if (!posts.length) {
    return (
      <EmptyState title="No posts yet">
        {own && <Button variant="outlined" component={Link} to="/feeds">Go to the feed</Button>}
      </EmptyState>
    );
  }

  return (
    <Box sx={{ display: "grid", gap: 2, alignItems: "start", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))" }}>
      {posts.map((post) => (
        <Paper key={post._id} component="article" variant="outlined" sx={{ p: 2, minWidth: 0, overflowWrap: "anywhere" }}>
          <Typography color="text.secondary" sx={{ fontSize: "0.85rem" }}>{timeLabel(post.createdAt)}</Typography>
          {post.caption && <Markdown>{post.caption}</Markdown>}
          {post.image && <Box component="img" src={post.image} alt="" loading="lazy" sx={{ display: "block", width: "100%", borderRadius: 1, mt: 1 }} />}
          <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
            {post.squad && <Button size="small" component={Link} to={`/squads/${post.squad._id || post.squad}`}>View squad</Button>}
            {own && <Button size="small" color="error" onClick={() => setDoomed(post._id)} sx={{ ml: "auto" }}>Delete</Button>}
          </Box>
        </Paper>
      ))}
      <Dialog open={Boolean(doomed)} onClose={() => setDoomed(null)} aria-labelledby="delete-post-title">
        <DialogTitle id="delete-post-title" variant="h3" component="h2">Delete this post?</DialogTitle>
        <DialogContent><DialogContentText>It cannot be brought back.</DialogContentText></DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDoomed(null)}>Keep it</Button>
          <Button variant="contained" color="error" loading={busy} onClick={remove}>Delete post</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

// What a player shows to others. Used by your own profile and by /players/:id.
// record: the stats, undefined while loading. actions: the buttons beside the name.
const PlayerView = ({ player, record, recordError, onRetry, actions, own, children }) => {
  const gamer = player.gamer || {};
  const facts = [
    ["Region", gamer.region],
    ["Time zone", gamer.timeZone],
    ["Languages", gamer.languages?.join(", ")],
    ["Platforms", gamer.platforms?.join(", ")],
    ["Playstyle", capital(gamer.playstyle)],
    ["Mic", gamer.mic === undefined ? "" : gamer.mic ? "Uses a mic" : "No mic"],
    ["Usually plays", gamer.availability?.map(capital).join(", ")],
  ].filter(([, value]) => value);
  const empty = !facts.length && !gamer.bio && !gamer.games?.length;

  return (
    <Box sx={{ display: "grid", gap: 4, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", justifyContent: "space-between" }}>
        <Box sx={{ fontSize: { xs: "1.1rem", sm: "1.5rem" }, minWidth: 0, maxWidth: "100%" }}>
          <PlayerName user={player} size={72}>
            <Typography component="h1" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>{player.name}</Typography>
          </PlayerName>
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>{actions}</Box>
      </Box>

      {children}

      <Box component="section">
        <Typography variant="h3" component="h2" sx={{ mb: 1 }}>Show-up record</Typography>
        {recordError ? (
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            <Typography color="error">{recordError}</Typography>
            <Button size="small" variant="outlined" onClick={onRetry}>Try again</Button>
          </Box>
        ) : !record ? (
          <Typography color="text.secondary">Loading record</Typography>
        ) : (
          <>
            <Typography sx={{ fontWeight: 600 }}>{recordText(record)}</Typography>
            {record.playAgain > 0 && (
              <Typography color="text.secondary">
                {record.playAgain === 1 ? "1 rating says play again" : `${record.playAgain} ratings say play again`}
              </Typography>
            )}
          </>
        )}
      </Box>

      <Box component="section">
        <Typography variant="h3" component="h2" sx={{ mb: 1 }}>Gamer details</Typography>
        {empty && <Typography color="text.secondary">{own ? "Nothing here yet. Edit your profile to get better matches." : "This player has not filled in their details."}</Typography>}
        {gamer.bio && <Typography sx={{ maxWidth: "65ch", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{gamer.bio}</Typography>}
        <Box component="dl" sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" }, gap: 2, my: 2, overflowWrap: "anywhere" }}>
          {facts.map(([label, value]) => (
            <Box key={label}>
              <Typography component="dt" color="text.secondary" sx={{ fontSize: "0.85rem" }}>{label}</Typography>
              <Typography component="dd" sx={{ m: 0, fontWeight: 600 }}>{value}</Typography>
            </Box>
          ))}
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {gamer.games?.map((game) => <Chip key={game.name} label={`${game.name}, ${game.skill}`} sx={{ maxWidth: "100%" }} />)}
        </Box>
      </Box>

      <Box component="section">
        <Typography variant="h3" component="h2" sx={{ mb: 2 }}>{own ? "Your posts" : "Posts"}</Typography>
        <Posts userId={player._id} own={own} />
      </Box>
    </Box>
  );
};

export default PlayerView;
