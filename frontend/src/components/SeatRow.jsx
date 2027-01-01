import { Box, Tooltip } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import PlayerAvatar from "./PlayerAvatar";

// The party as seats: one tile per player, open seats outlined in lime.
const SeatRow = ({ squad, size = 38 }) => {
  const open = squad.isOver || squad.status === "closed" ? 0 : Math.max(0, squad.size - squad.members.length);
  const tile = { width: size, height: size, borderRadius: 1, flexShrink: 0 };

  return (
    <Box role="img" aria-label={`${squad.members.length} of ${squad.size} seats taken`} sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
      {squad.members.map((m, i) => (
        <Tooltip key={m?._id || i} title={m ? `@${m.username}` : "Deleted player"}>
          <PlayerAvatar className="pop" style={{ "--i": i }} user={m} size={size} />
        </Tooltip>
      ))}
      {Array.from({ length: open }, (_, i) => (
        <Box key={`open-${i}`} className={i === 0 ? "breathe" : undefined} sx={{ ...tile, boxSizing: "border-box", border: "1.5px dashed", borderColor: "seat.main", color: "seat.main", display: "grid", placeItems: "center" }}>
          <AddIcon sx={{ fontSize: size * 0.45 }} />
        </Box>
      ))}
    </Box>
  );
};

export default SeatRow;
