import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Box, IconButton, MenuItem, MenuList, Popover, Typography } from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import { timeLabel } from "../format";

const NotificationBell = ({ items, unread, markRead }) => {
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);

  const open = (e) => {
    setAnchor(e.currentTarget);
    if (unread) markRead();
  };

  return (
    <>
      <IconButton aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} aria-haspopup="dialog" onClick={open}>
        <Badge badgeContent={unread} max={9} color="primary"><NotificationsIcon key={unread} className={unread ? "ring" : undefined} fontSize="small" /></Badge>
      </IconButton>
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={close} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{ paper: { role: "dialog", "aria-label": "Notifications", sx: { width: 340, maxWidth: "calc(100vw - 32px)", maxHeight: 440 } } }}>
        <Typography variant="h3" component="h2" sx={{ p: 2, pb: 1 }}>Notifications</Typography>
        {items.length ? (
          <MenuList autoFocusItem>
            {items.map(({ _id, text, link, read, createdAt }) => (
              <MenuItem key={_id} component={Link} to={link} onClick={close} sx={{ gap: 1.5, alignItems: "flex-start", whiteSpace: "normal" }}>
                <Box sx={{ width: 8, height: 8, mt: 1, borderRadius: "50%", flexShrink: 0, bgcolor: read ? "transparent" : "primary.light" }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ overflowWrap: "anywhere", fontWeight: read ? 400 : 600 }}>{text}</Typography>
                  <Typography color="text.secondary" sx={{ fontSize: "0.85rem" }}>{timeLabel(createdAt)}</Typography>
                </Box>
              </MenuItem>
            ))}
          </MenuList>
        ) : (
          <Typography color="text.secondary" sx={{ p: 2, pt: 0 }}>Nothing yet. You will hear when someone joins your squad and before it starts.</Typography>
        )}
      </Popover>
    </>
  );
};

export default NotificationBell;
