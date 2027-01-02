import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Box, Button, Link as MuiLink, Skeleton, TextField, Typography } from "@mui/material";
import api, { errorText } from "../../api";
import { seen } from "../../seen";
import PageHead from "../../components/PageHead";
import EmptyState from "../../components/EmptyState";
import GameCard from "../../components/GameCard";

const grid = { display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(min(240px, 100%), 1fr))" };

const Games = () => {
  const [search, setSearch] = useState("");
  const [result, setResult] = useState(() => seen.get("/games"));
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const q = search.trim();

  useEffect(() => {
    const controller = new AbortController();
    setResult(q ? null : seen.get("/games"));
    setError("");
    const timer = setTimeout(() => {
      api.get(q ? "/games/search" : "/games/trending", { params: q ? { q } : {}, signal: controller.signal })
        .then(({ data }) => {
          if (!q) seen.set("/games", data);
          setResult(data);
        })
        .catch((err) => !controller.signal.aborted && setError(errorText(err, "Could not load games.")));
    }, q ? 350 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, attempt]);

  return (
    <>
      <PageHead title="Games people are playing" text="Pick a game and find players for it.">
        <Button variant="outlined" component={Link} to="/suggest">Ask for a suggestion</Button>
      </PageHead>

      <TextField type="search" label="Search games" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ mb: 3, maxWidth: 420 }} />

      {error ? (
        <EmptyState title={error}><Button variant="outlined" onClick={() => setAttempt(attempt + 1)}>Try again</Button></EmptyState>
      ) : !result ? (
        <Box sx={grid}>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <Skeleton key={n} variant="rounded" height={280} />)}</Box>
      ) : result.games.length === 0 ? (
        <EmptyState title={q ? `No games found for "${q}"` : "No games to show right now"}>
          {q ? (
            <Button variant="outlined" onClick={() => setSearch("")}>Clear search</Button>
          ) : (
            <Button variant="outlined" onClick={() => setAttempt(attempt + 1)}>Try again</Button>
          )}
        </EmptyState>
      ) : (
        <Box sx={grid}>{result.games.map((g, i) => <Box key={g.id} className="rise" style={{ "--i": i }} sx={{ display: "grid", minWidth: 0 }}><GameCard game={g} /></Box>)}</Box>
      )}

      {result?.source === "rawg" && (
        <Typography color="text.secondary" sx={{ mt: 3, fontSize: "0.85rem" }}>
          <MuiLink href="https://rawg.io" target="_blank" rel="noopener noreferrer" color="primary.light">Game data from RAWG</MuiLink>
        </Typography>
      )}
    </>
  );
};

export default Games;
