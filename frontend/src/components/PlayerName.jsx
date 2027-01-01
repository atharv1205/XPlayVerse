import { Box, Link as MuiLink, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import VerifiedIcon from "@mui/icons-material/Verified";
import PlayerAvatar from "./PlayerAvatar";

// Avatar, @username and badge, linking to the player's page. user is null when the account was deleted.
const PlayerName = ({ user, size = 32, children }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
    <PlayerAvatar user={user} size={size} />
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
        {user ? (
          <MuiLink component={Link} to={`/players/${user._id}`} underline="hover" color="text.primary" noWrap sx={{ fontWeight: 600 }}>
            @{user.username}
          </MuiLink>
        ) : (
          <Typography color="text.secondary">Deleted player</Typography>
        )}
        {user?.isVerified && <VerifiedIcon titleAccess="Verified" sx={{ fontSize: 16, color: "verified.main" }} />}
      </Box>
      {children}
    </Box>
  </Box>
);

export default PlayerName;
