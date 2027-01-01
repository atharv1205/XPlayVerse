import { useEffect, useRef, useState } from "react";
import { Box, Button, Link as MuiLink, Paper, TextField, Typography } from "@mui/material";
import api, { errorText } from "../../api";
import PageHead from "../../components/PageHead";
import EmptyState from "../../components/EmptyState";
import GameCard from "../../components/GameCard";
import Loading from "../../components/Loading";
import Markdown from "../../components/Markdown";

const examples = [
  "Shooters like Valorant that run on a modest PC",
  "Relaxed co-op games for two friends",
  "Competitive games with short matches",
];

const GameSuggestor = () => {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  const ask = async (text) => {
    if (!text.trim()) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setQuery(text);
    setAnswer(null);
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/recommend", { query: text.trim() }, { signal: controller.signal });
      setAnswer(data);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(errorText(err, "Could not get suggestions."));
    }
    setLoading(false);
  };

  const submit = (e) => {
    e.preventDefault();
    ask(query);
  };

  const games = answer?.rawgResults || [];

  return (
    <>
      <PageHead title="Ask for a suggestion" text="Describe what you feel like playing." />

      <Box component="form" onSubmit={submit} sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, maxWidth: 680 }}>
        <TextField label="Your question" value={query} onChange={(e) => setQuery(e.target.value)} sx={{ flex: "1 1 240px", width: "auto" }} />
        <Button type="submit" variant="contained" disabled={loading || !query.trim()}>Suggest games</Button>
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1.5, mb: 3 }}>
        {examples.map((text) => (
          <Button key={text} size="small" variant="outlined" disabled={loading} onClick={() => ask(text)} sx={{ textAlign: "left" }}>{text}</Button>
        ))}
      </Box>

      {loading ? (
        <Loading label="Thinking" />
      ) : error ? (
        <EmptyState title={error}>
          <Button variant="outlined" disabled={!query.trim()} onClick={() => ask(query)}>Try again</Button>
        </EmptyState>
      ) : !answer ? (
        <EmptyState title="No suggestions yet" text="Ask a question or pick one of the examples." />
      ) : !answer.aiText && !games.length ? (
        <EmptyState title="Nothing came back" text="Try describing it differently." />
      ) : (
        <Box aria-live="polite">
          {answer.aiText && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 3, maxWidth: 780 }}><Markdown>{answer.aiText}</Markdown></Paper>
          )}
          {games.length > 0 && (
            <>
              <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(min(240px, 100%), 1fr))" }}>
                {games.map((g, i) => <Box key={g.id} className="rise" style={{ "--i": i }} sx={{ display: "grid", minWidth: 0 }}><GameCard game={g} /></Box>)}
              </Box>
              <Typography sx={{ mt: 3, fontSize: "0.85rem" }}>
                <MuiLink href="https://rawg.io" target="_blank" rel="noopener noreferrer" color="primary.light">Game data from RAWG</MuiLink>
              </Typography>
            </>
          )}
        </Box>
      )}
    </>
  );
};

export default GameSuggestor;
