import { Avatar } from "@mui/material";
import { nameHue } from "../format";

// user is null when the account was deleted.
const PlayerAvatar = ({ user, size = 32, ...props }) => {
  const hue = nameHue(user?.username, 200, 140);
  return (
    <Avatar {...props} src={user?.profilePicture || undefined} alt="" variant="rounded"
      sx={{ width: size, height: size, flexShrink: 0, bgcolor: `hsl(${hue} 42% 34%)`, color: `hsl(${hue} 90% 92%)`, fontSize: size * 0.44, fontWeight: 600 }}>
      {user?.username?.[0]?.toUpperCase() || "?"}
    </Avatar>
  );
};

export default PlayerAvatar;
