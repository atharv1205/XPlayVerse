import { Box, Link as TextLink, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import ExampleSquad from "./ExampleSquad";

// Frame for log in and sign up: the form on one side, an example squad beside it on wider screens.
const AuthLayout = ({ title, text, children }) => (
  <Box sx={{ minHeight: "100dvh", display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" } }}>
    <Box component="main" sx={{ display: "flex", flexDirection: "column", p: { xs: 2, md: 4 } }}>
      <Box component={Link} to="/" sx={{ display: "flex", alignSelf: "flex-start", alignItems: "center", gap: 1.25, color: "text.primary", textDecoration: "none" }}>
        <Box component="img" src="/logo.png" alt="" sx={{ width: 34, height: 34 }} />
        <Typography variant="h3" component="span">XPlayVerse</Typography>
      </Box>
      <Box sx={{ width: "100%", maxWidth: 400, m: "auto", py: 4 }}>
        <Typography variant="h2" component="h1">{title}</Typography>
        {text && <Typography color="text.secondary" sx={{ mt: 0.5, overflowWrap: "anywhere" }}>{text}</Typography>}
        <Box sx={{ mt: 3 }}>{children}</Box>
      </Box>
      <TextLink color="primary.light" component={Link} to="/privacy" sx={{ alignSelf: "center" }}>Privacy policy</TextLink>
    </Box>
    <Box sx={{ display: { xs: "none", md: "grid" }, placeItems: "center", bgcolor: "primary.dark", p: 6, position: "sticky", top: 0, height: "100dvh", boxSizing: "border-box" }}>
      <Box sx={{ width: "100%", maxWidth: 440 }}><ExampleSquad /></Box>
    </Box>
  </Box>
);

export default AuthLayout;
