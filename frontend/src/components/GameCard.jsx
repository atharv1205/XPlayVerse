import { Box, Button, Paper, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import StarIcon from "@mui/icons-material/Star";
import GameCover from "./GameCover";

const GameCard = ({ game }) => (
  <Paper component="article" variant="outlined" sx={{ display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
    <Box sx={{ position: "relative", aspectRatio: "16 / 9" }}>
      <GameCover name={game.name} image={game.background_image} sx={{ position: "absolute", inset: 0 }} />
    </Box>
    <Box sx={{ p: 2, flex: 1, display: "flex", flexDirection: "column", gap: 1 }}>
      <Typography variant="h3" component="h2" sx={{ overflowWrap: "anywhere" }}>{game.name}</Typography>
      <Box sx={{ display: "flex", gap: 2, color: "text.secondary", fontSize: "0.9rem" }}>
        {game.rating > 0 && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <StarIcon titleAccess="Rating" sx={{ fontSize: 16, color: "primary.light" }} />
            {game.rating.toFixed(1)}
          </Box>
        )}
        {game.released && <span>{game.released.slice(0, 4)}</span>}
      </Box>
      {game.genres?.length > 0 && (
        <Typography color="text.secondary" sx={{ fontSize: "0.9rem" }}>{game.genres.map((g) => g.name).join(", ")}</Typography>
      )}
      <Button variant="outlined" component={Link} to={`/squads?game=${encodeURIComponent(game.name)}`} aria-label={`Find a squad for ${game.name}`} sx={{ mt: "auto" }}>
        Find a squad
      </Button>
    </Box>
  </Paper>
);

export default GameCard;
