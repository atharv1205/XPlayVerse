import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Box, Button, IconButton, Typography } from "@mui/material";
import GroupsIcon from "@mui/icons-material/Groups";
import DynamicFeedIcon from "@mui/icons-material/DynamicFeed";
import ForumIcon from "@mui/icons-material/Forum";
import MailIcon from "@mui/icons-material/Mail";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import LogoutIcon from "@mui/icons-material/Logout";
import { useAuth } from "../auth";
import { useToast } from "../toast";
import socket from "../socket";
import useNotifications from "../useNotifications";
import NotificationBell from "./NotificationBell";
import PlayerAvatar from "./PlayerAvatar";

const links = [
  { label: "Squads", to: "/squads", Icon: GroupsIcon },
  { label: "Feed", to: "/feeds", Icon: DynamicFeedIcon },
  { label: "Rooms", to: "/rooms", Icon: ForumIcon },
  { label: "Chat", to: "/chat", Icon: MailIcon },
  { label: "Games", to: "/games", Icon: SportsEsportsIcon },
];

const Brand = () => (
  <Box component={Link} to="/squads" sx={{ display: "flex", alignItems: "center", gap: 1.25, color: "text.primary", textDecoration: "none" }}>
    <Box component="img" src="/logo.png" alt="" sx={{ width: 34, height: 34 }} />
    <Typography variant="h3" component="span">XPlayVerse</Typography>
  </Box>
);

const Shell = () => {
  const { user, loading, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const notifications = useNotifications(user?._id);

  useEffect(() => {
    const onNotify = ({ text, link }) => toast(text, "info", link);
    const onChatError = ({ message }) => toast(message, "error");
    const onDirect = ({ sender, content }) => {
      if (!sender || sender._id === user?._id || pathname === `/chat/${sender._id}`) return;
      toast(`@${sender.username}: ${content.slice(0, 80)}`, "info", `/chat/${sender._id}`);
    };
    socket.on("receive_private_message", onDirect);
    socket.on("notify", onNotify);
    socket.on("chat_error", onChatError);
    return () => {
      socket.off("receive_private_message", onDirect);
      socket.off("notify", onNotify);
      socket.off("chat_error", onChatError);
    };
  }, [toast, pathname, user?._id]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch {
      toast("Could not log out. Check your connection and try again.", "error");
    }
  };

  const avatar = <PlayerAvatar user={user} size={34} />;

  const navItem = {
    display: "flex", alignItems: "center", color: "text.secondary", textDecoration: "none", fontWeight: 600, borderRadius: 1,
    transition: "color .2s, background-color .2s", "& svg": { transition: "transform .2s, color .2s" }, "&:hover svg": { transform: "scale(1.15)" },
    "&:hover": { color: "text.primary" },
    "&:focus-visible": { outline: "2px solid", outlineColor: "primary.light", outlineOffset: -2 },
  };

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: { xs: "column", md: "row" } }}>
      {/* Desktop rail */}
      <Box component="nav" aria-label="Main" sx={{ display: { xs: "none", md: "flex" }, flexDirection: "column", width: 220, flexShrink: 0, position: "sticky", top: 0, height: "100dvh", boxSizing: "border-box", p: 2, borderRight: 1, borderColor: "divider" }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 4, mt: 0.5 }}>
          <Brand />
          {user && <NotificationBell {...notifications} />}
        </Box>
        {links.map(({ label, to, Icon }) => (
          <Box key={to} component={NavLink} to={to} sx={{ ...navItem, gap: 1.5, px: 1.5, py: 1.25, mb: 0.5, "&.active": { bgcolor: "raised.main", color: "text.primary", "& svg": { color: "primary.light" } } }}>
            <Icon fontSize="small" /> {label}
          </Box>
        ))}
        <Box sx={{ mt: "auto" }}>
          {user ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <Box component={NavLink} to="/profile" sx={{ ...navItem, gap: 1.25, p: 1, flex: 1, minWidth: 0, color: "text.primary" }}>
                {avatar}<Typography noWrap sx={{ fontWeight: 600 }}>@{user.username}</Typography>
              </Box>
              <IconButton aria-label="Log out" onClick={handleLogout}><LogoutIcon fontSize="small" /></IconButton>
            </Box>
          ) : !loading && (
            <Button fullWidth variant="contained" component={Link} to={`/login?next=${encodeURIComponent(pathname)}`}>Log in</Button>
          )}
        </Box>
      </Box>

      {/* Phone top bar */}
      <Box component="header" sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", justifyContent: "space-between", px: 2, height: 56, flexShrink: 0, borderBottom: 1, borderColor: "divider", position: "sticky", top: 0, bgcolor: "background.default", zIndex: 10 }}>
        <Brand />
        {user ? (
          <Box sx={{ display: "flex", gap: 0.5 }}>
            <NotificationBell {...notifications} />
            <IconButton component={Link} to="/profile" aria-label="Your profile" sx={{ p: 0.5 }}>{avatar}</IconButton>
            <IconButton aria-label="Log out" onClick={handleLogout}><LogoutIcon fontSize="small" /></IconButton>
          </Box>
        ) : !loading && (
          <Button size="small" variant="contained" component={Link} to={`/login?next=${encodeURIComponent(pathname)}`}>Log in</Button>
        )}
      </Box>

      <Box component="main" sx={{ flex: 1, minWidth: 0, px: { xs: 2, md: 4 }, pt: { xs: 2.5, md: 4 }, pb: { xs: "calc(88px + env(safe-area-inset-bottom))", md: 6 } }}>
        <Box sx={{ maxWidth: 1160, mx: "auto" }}><Outlet /></Box>
      </Box>

      {/* Phone tab bar */}
      <Box component="nav" aria-label="Main" sx={{ display: { xs: "grid", md: "none" }, gridTemplateColumns: "repeat(5, 1fr)", position: "fixed", bottom: 0, left: 0, right: 0, bgcolor: "background.paper", borderTop: 1, borderColor: "divider", pb: "env(safe-area-inset-bottom)", zIndex: 10 }}>
        {links.map(({ label, to, Icon }) => (
          <Box key={to} component={NavLink} to={to} sx={{ ...navItem, flexDirection: "column", justifyContent: "center", gap: 0.25, height: 60, fontSize: "0.75rem", "&.active": { color: "primary.light" } }}>
            <Icon fontSize="small" /> {label}
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export default Shell;
