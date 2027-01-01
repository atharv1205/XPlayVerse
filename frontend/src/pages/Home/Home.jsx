import { Link } from "react-router-dom";
import { Box, Button, Link as TextLink, Paper, Typography } from "@mui/material";
import { useAuth } from "../../auth";
import ExampleSquad from "../../components/ExampleSquad";

const steps = [
  { title: "Say what you play", text: "Add your games, skill, region and the hours you are usually on. Every squad then gets a match score that tells you why it fits." },
  { title: "Take a seat", text: "Pick an open seat in a squad, or post your own in a sentence and let AI fill in the form. The chat opens the moment you join." },
  { title: "Play, then vouch", text: "Afterwards, say who showed up and who you would play with again. That record follows every player." },
];

const Home = () => {
  const { user } = useAuth();

  return (
    <Box sx={{ maxWidth: 1160, mx: "auto", px: { xs: 2, md: 4 } }}>
      <Box component="header" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 2.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
          <Box component="img" src="/logo.png" alt="" sx={{ width: 38, height: 38 }} />
          <Typography variant="h3" component="span">XPlayVerse</Typography>
        </Box>
        {user ? <Button component={Link} to="/squads">Open the app</Button> : <Button component={Link} to="/login">Log in</Button>}
      </Box>

      <Box component="main" sx={{ position: "relative" }}>
        {/* Slow light behind the hero */}
        <Box aria-hidden sx={{ position: "absolute", zIndex: -1, top: -120, left: "50%", width: "100vw", height: 760, transform: "translateX(-50%)", overflow: "hidden", pointerEvents: "none", maskImage: "linear-gradient(#000 55%, transparent)" }}>
          <Box className="drift" sx={{ position: "absolute", inset: "-10%", background: "radial-gradient(38% 45% at 72% 38%, rgb(108 92 231 / .38), transparent), radial-gradient(28% 36% at 22% 62%, rgb(167 155 255 / .14), transparent)" }} />
        </Box>
        <Box sx={{ display: "grid", gap: { xs: 5, md: 8 }, alignItems: "center", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "1.1fr 1fr" }, py: { xs: 5, md: 11 } }}>
          <Box>
            <Typography variant="h1" className="rise">Never queue alone again</Typography>
            <Typography className="rise" style={{ "--i": 2 }} color="text.secondary" sx={{ mt: 2.5, mb: 4, fontSize: "1.2rem", maxWidth: 480 }}>
              Find people to play with tonight, matched on game, skill, region and time. Everyone carries a record of showing up.
            </Typography>
            <Box className="rise" style={{ "--i": 4 }} sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
              <Button variant="contained" size="large" component={Link} to={user ? "/squads" : "/signup"}>{user ? "Find your squad" : "Create your account"}</Button>
              <Button variant="outlined" size="large" component={Link} to="/games">See popular games</Button>
            </Box>
          </Box>
          <Box className="rise" style={{ "--i": 3 }}><ExampleSquad /></Box>
        </Box>

        <Typography variant="h2" sx={{ mb: 4 }}>How it works</Typography>
        <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: { xs: 4, md: 5 }, gridTemplateColumns: { md: "repeat(3, 1fr)" } }}>
          {steps.map((s, i) => (
            <Box component="li" className="reveal" key={s.title} sx={{ borderTop: 2, borderColor: "primary.main", pt: 2.5 }}>
              <Typography variant="h3">{i + 1}. {s.title}</Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>{s.text}</Typography>
            </Box>
          ))}
        </Box>

        <Paper className="reveal" variant="outlined" sx={{ my: { xs: 7, md: 11 }, p: { xs: 3, md: 5 }, display: "flex", flexWrap: "wrap", gap: 3, alignItems: "center", justifyContent: "space-between" }}>
          <Box sx={{ maxWidth: 600 }}>
            <Typography variant="h2">Already have a group?</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Post the squad and send one link. Your friends see the time, the game and the open seats before they ever sign up.
            </Typography>
          </Box>
          <Button variant="contained" size="large" component={Link} to="/squads?new=1">Post a squad</Button>
        </Paper>
      </Box>

      <Box component="footer" sx={{ borderTop: 1, borderColor: "divider", py: 4, color: "text.secondary", display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "space-between" }}>
        <Typography>Developed by <TextLink color="primary.light" href="https://github.com/atharv1205" target="_blank" rel="noopener" sx={{ fontWeight: 700 }}>Atharva Dudhe</TextLink>. Built with love on the MERN stack.</Typography>
        <Typography>© {new Date().getFullYear()} XPlayVerse. <TextLink color="primary.light" component={Link} to="/privacy">Privacy policy</TextLink></Typography>
      </Box>
    </Box>
  );
};

export default Home;
