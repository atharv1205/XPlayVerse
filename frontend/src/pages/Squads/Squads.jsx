import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Box, Button, Paper, Skeleton, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import api, { errorText } from "../../api";
import socket from "../../socket";
import { useAuth } from "../../auth";
import { seen } from "../../seen";
import useOptions from "../../useOptions";
import PageHead from "../../components/PageHead";
import EmptyState from "../../components/EmptyState";
import SquadCard from "../../components/SquadCard";
import Pick from "../../components/Pick";
import SquadForm from "./SquadForm";

// Filters live in the address bar, so a filtered board can be shared and survives a reload.
const Squads = () => {
  const { user } = useAuth();
  const options = useOptions();
  const [params, setParams] = useSearchParams();
  const opened = useRef(false);
  const [error, setError] = useState("");

  const query = new URLSearchParams(params);
  query.delete("new");
  const queryText = query.toString();
  const creating = params.has("new");
  const url = `/squads?${queryText}`;
  const [squads, setSquads] = useState(() => seen.get(url));

  const setParam = (key, value) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: true });

  const load = useCallback(async (signal) => {
    try {
      const { data } = await api.get(url, { signal });
      seen.set(url, data);
      setSquads(data);
      setError("");
    } catch (err) {
      if (signal?.aborted) return;
      setError(errorText(err, "Could not load squads."));
    }
  }, [url]);

  useEffect(() => {
    const controller = new AbortController();
    // The wait is for typing in the game filter, so the first load skips it.
    const timer = setTimeout(() => load(controller.signal), opened.current ? 200 : 0);
    opened.current = true;
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [load]);

  useEffect(() => {
    let timer;
    const onChange = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 400);
    };
    socket.on("squad_updated", onChange);
    return () => {
      clearTimeout(timer);
      socket.off("squad_updated", onChange);
    };
  }, [load]);

  const mine = params.get("mine") === "1";
  const filtered = ["game", "region", "platform", "playstyle"].some((k) => params.get(k));
  const needsProfile = user && !user.gamer?.games?.length;

  return (
    <>
      <PageHead title="Find your squad" text="Pick an open seat, or post a squad and let players come to you.">
        <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={() => setParam("new", "1")}>Post a squad</Button>
      </PageHead>

      {needsProfile && (
        <Paper variant="outlined" sx={{ p: 2, mb: 3, display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", justifyContent: "space-between", borderColor: "primary.main" }}>
          <Box>
            <Typography sx={{ fontWeight: 600 }}>Add the games you play to get match scores</Typography>
            <Typography color="text.secondary">Squads are then sorted by game, skill, region and the hours you usually play.</Typography>
          </Box>
          <Button variant="outlined" component={Link} to="/profile?edit=1">Set up profile</Button>
        </Paper>
      )}

      <Box sx={{ display: "grid", gap: 1.5, mb: 3, alignItems: "center", gridTemplateColumns: { xs: "1fr 1fr", lg: "auto 1.4fr 1fr 1fr 1fr" } }}>
        <ToggleButtonGroup exclusive size="small" value={mine ? "mine" : "all"} onChange={(_, v) => v && setParam("mine", v === "mine" ? "1" : "")} aria-label="Which squads" sx={{ gridColumn: { xs: "1 / -1", lg: "auto" } }}>
          <ToggleButton value="all" sx={{ px: 2, textTransform: "none" }}>All squads</ToggleButton>
          <ToggleButton value="mine" sx={{ px: 2, textTransform: "none" }}>My squads</ToggleButton>
        </ToggleButtonGroup>
        <TextField label="Game" value={params.get("game") || ""} onChange={(e) => setParam("game", e.target.value)} />
        <Pick label="Region" options={options.regions} anyLabel="Any region" value={params.get("region") || ""} onChange={(v) => setParam("region", v)} />
        <Pick label="Platform" options={options.platforms} anyLabel="Any platform" value={params.get("platform") || ""} onChange={(v) => setParam("platform", v)} />
        <Pick label="Playstyle" options={options.playstyles} anyLabel="Any playstyle" value={params.get("playstyle") || ""} onChange={(v) => setParam("playstyle", v)} />
      </Box>

      {error ? (
        <EmptyState title={error}><Button variant="outlined" onClick={() => load()}>Try again</Button></EmptyState>
      ) : !squads ? (
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { md: "1fr 1fr" } }}>
          {[1, 2, 3, 4].map((n) => <Skeleton key={n} variant="rounded" height={160} />)}
        </Box>
      ) : squads.length === 0 ? (
        <EmptyState
          title={mine ? "You are not in a squad yet" : filtered ? "No open squads match these filters" : "No open squads right now"}
          text="Post one and send the link to your friends. They can see it without an account."
        >
          <Button variant="contained" onClick={() => setParam("new", "1")}>Post a squad</Button>
          {(mine || filtered) && <Button variant="outlined" onClick={() => setParams({})}>Show all squads</Button>}
        </EmptyState>
      ) : (
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" } }}>
          {squads.map((s, i) => <Box key={s._id} className="rise" style={{ "--i": i }} sx={{ display: "grid" }}><SquadCard squad={s} /></Box>)}
        </Box>
      )}

      {creating && <SquadForm gameName={params.get("game") || ""} onClose={() => setParam("new", "")} />}
    </>
  );
};

export default Squads;
