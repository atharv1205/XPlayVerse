import { useEffect, useState } from "react";
import { Box, Button, Paper, Typography } from "@mui/material";
import api, { errorText } from "../../api";
import { useToast } from "../../toast";

// One question per player: did they show up, and would you play with them again?
const choices = [
  { label: "Play again", value: { showedUp: true, playAgain: true } },
  { label: "Showed up", value: { showedUp: true, playAgain: false } },
  { label: "No-show", value: { showedUp: false, playAgain: false } },
];

const same = (a, b) => a && a.showedUp === b.showedUp && a.playAgain === b.playAgain;

const RateSquad = ({ squad, meId }) => {
  const toast = useToast();
  const [ratings, setRatings] = useState({});

  useEffect(() => {
    api.get(`/squads/${squad._id}/ratings`).then(
      ({ data }) => setRatings(Object.fromEntries(data.map((r) => [r.to, r]))),
      () => {} // The buttons still work; only earlier answers are missing.
    );
  }, [squad._id]);

  const rate = async (userId, value) => {
    const before = ratings[userId];
    setRatings((r) => ({ ...r, [userId]: value }));
    try {
      await api.post(`/squads/${squad._id}/ratings`, { userId, ...value });
    } catch (err) {
      setRatings((r) => ({ ...r, [userId]: before }));
      toast(errorText(err, "Could not save your rating."), "error");
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="h3" component="h2">How was the squad?</Typography>
      <Typography color="text.secondary" sx={{ fontSize: "0.9rem" }}>Your answers build each player&apos;s show-up record.</Typography>
      {squad.members.filter((m) => m && m._id !== meId).map((m) => (
        <Box key={m._id} role="group" aria-label={`Rate ${m.username}`} sx={{ mt: 2 }}>
          <Typography sx={{ fontWeight: 600, mb: 0.75 }}>@{m.username}</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {choices.map(({ label, value }) => {
              const picked = same(ratings[m._id], value);
              return <Button key={label} size="small" variant={picked ? "contained" : "outlined"} aria-pressed={Boolean(picked)} onClick={() => rate(m._id, value)}>{label}</Button>;
            })}
          </Box>
        </Box>
      ))}
    </Paper>
  );
};

export default RateSquad;
