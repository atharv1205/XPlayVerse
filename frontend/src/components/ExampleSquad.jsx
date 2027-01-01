import { useEffect, useState } from "react";
import { Box, Paper, Typography } from "@mui/material";
import SeatRow from "./SeatRow";

const SIZE = 5;
const players = [
  { _id: "1", username: "mira" },
  { _id: "2", username: "kenji" },
  { _id: "3", username: "zoya" },
  { _id: "4", username: "rook" },
];

// The example party fills seat by seat and leaves the last one for you.
const ExampleSquad = () => {
  const [seated, setSeated] = useState(1);

  useEffect(() => {
    if (seated >= players.length) return;
    const timer = setTimeout(() => setSeated((n) => n + 1), 1100);
    return () => clearTimeout(timer);
  }, [seated]);

  const open = SIZE - seated;
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 }, width: "100%", boxSizing: "border-box" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
        <Typography color="text.secondary">Valorant</Typography>
        <Typography sx={{ fontWeight: 600 }}>Today 21:00</Typography>
      </Box>
      <Typography sx={{ typography: "h2", mt: 1, mb: 3 }}>Ranked, calm comms, no tilting</Typography>
      <SeatRow squad={{ size: SIZE, members: players.slice(0, seated), status: "open" }} size={54} />
      <Typography sx={{ mt: 2, fontWeight: 600, color: "seat.main" }}>
        {open === 1 ? "1 seat open. It could be yours." : `${open} seats open`}
      </Typography>
    </Paper>
  );
};

export default ExampleSquad;
