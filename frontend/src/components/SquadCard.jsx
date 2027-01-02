import { Box, Paper, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import GameCover from "./GameCover";
import SeatRow from "./SeatRow";
import { capital, startLabel } from "../format";

export const seatText = (squad) => {
  if (squad.status === "closed") return "Closed";
  if (squad.isOver) return "Finished";
  if (squad.isFull) return "Full";
  const open = squad.size - squad.members.length;
  return `${open} seat${open === 1 ? "" : "s"} open`;
};

// The whole card is one link to the squad page.
const SquadCard = ({ squad }) => {
  const open = squad.status === "open" && !squad.isOver && !squad.isFull;
  return (
    <Paper
      component={Link}
      to={`/squads/${squad._id}`}
      state={squad}
      variant="outlined"
      sx={{
        display: "grid", gridTemplateColumns: { xs: "84px 1fr", sm: "132px 1fr" }, overflow: "hidden", textDecoration: "none", color: "text.primary",
        transition: "border-color .2s, background-color .2s, transform .25s, box-shadow .25s",
        "& .cover": { transition: "transform .5s cubic-bezier(.2,.7,.2,1)" },
        "&:hover": { borderColor: "primary.light", bgcolor: "raised.main", transform: "translateY(-3px)", boxShadow: "0 14px 34px -18px #6C5CE7" },
        "&:hover .cover": { transform: "scale(1.06)" },
        "&:focus-visible": { outline: "2px solid", outlineColor: "primary.light", outlineOffset: 2 },
      }}
    >
      <Box sx={{ position: "relative", minHeight: 150, overflow: "hidden" }}>
        <GameCover name={squad.game.name} image={squad.game.image} sx={{ position: "absolute", inset: 0, p: { xs: 1, sm: 1.5 }, fontSize: { xs: "0.85rem", sm: "1.2rem" } }} />
      </Box>
      <Box sx={{ p: 2, minWidth: 0, display: "flex", flexDirection: "column", gap: 1 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
          <Typography color="text.secondary" noWrap>{squad.game.name}</Typography>
          <Typography sx={{ whiteSpace: "nowrap", fontWeight: 600 }}>{startLabel(squad.startsAt)}</Typography>
        </Box>
        <Typography variant="h3" sx={{ overflowWrap: "anywhere" }}>{squad.title}</Typography>
        <Typography color="text.secondary" sx={{ fontSize: "0.9rem" }}>
          {[squad.region, squad.platform, capital(squad.playstyle), squad.skill === "any" ? "Any skill" : capital(squad.skill), squad.mic && "Mic needed"].filter(Boolean).join(", ")}
        </Typography>
        <Box sx={{ mt: "auto", pt: 0.5, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
          <SeatRow squad={squad} size={32} />
          <Typography sx={{ color: open ? "seat.main" : "text.secondary", fontWeight: 600, fontSize: "0.9rem" }}>{seatText(squad)}</Typography>
          {squad.match && (
            <Typography sx={{ ml: "auto", fontSize: "0.9rem", color: "primary.light", fontWeight: 600 }}>{squad.match.score}% match</Typography>
          )}
        </Box>
      </Box>
    </Paper>
  );
};

export default SquadCard;
