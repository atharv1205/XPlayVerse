import { useState } from "react";
import { Box } from "@mui/material";
import { nameHue, smallCover } from "../format";

// Game art, or a tile with the game's name when there is no image or it fails to load.
const GameCover = ({ name = "", image, sx }) => {
  const [broken, setBroken] = useState(null);

  if (image && broken !== image) {
    return (
      <Box component="img" className="cover" src={smallCover(image)} alt="" loading="lazy" onError={() => setBroken(image)}
        sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...sx }} />
    );
  }

  const hue = nameHue(name, 200, 140);
  return (
    <Box aria-hidden className="cover" sx={{
      width: "100%", height: "100%", display: "flex", alignItems: "flex-end", p: 1.5, overflow: "hidden", boxSizing: "border-box",
      background: `linear-gradient(145deg, hsl(${hue + 25} 50% 32%), hsl(${hue} 50% 18%))`, color: `hsl(${hue} 80% 88%)`,
      typography: "h3", lineHeight: 1.05, overflowWrap: "anywhere", ...sx,
    }}>
      {name}
    </Box>
  );
};

export default GameCover;
