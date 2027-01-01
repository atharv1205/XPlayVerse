import { Link } from "react-router-dom";
import { Box, Link as TextLink, Typography } from "@mui/material";

// Keep this true: change it together with what the app stores or sends to other services.
const sections = [
  { title: "What we keep", items: [
    "Your account: name, username, email and profile picture. If you sign in with Google, we get these from Google together with your Google account id. We never see your Google password.",
    "If you sign up with a password, only a scrambled (hashed) version of it.",
    "The gamer details you choose to add, such as games, region, time zone, languages and usual hours.",
    "What you do here: squads, posts, likes, comments, chat messages, ratings and notifications.",
    "When you last logged in.",
  ] },
  { title: "Who can see it", items: [
    "Your email is shown only to you.",
    "Other signed-in players can see your profile, posts and show-up record. Ratings are counted together, so players do not see who gave them.",
    "Anyone with the link can open a squad page and see its details and players, without an account.",
    "Squad chats are for that squad, and direct messages are for the two people in them. They are not end-to-end encrypted, so the person who runs XPlayVerse could technically read them in the database.",
  ] },
  { title: "Services we use", items: [
    "Render runs the site and MongoDB Atlas stores the data.",
    "Google handles Google sign-in and serves the fonts.",
    "When these features are switched on: Google Gemini gets the text you send to an AI feature, Cloudinary stores images you upload, RAWG answers game searches, and PayPal handles payments for the verified badge. We never see your card details.",
    "We do not sell your data, show ads or use tracking cookies.",
  ] },
  { title: "Cookies", items: [
    "One cookie keeps you logged in for up to 7 days. Another protects Google sign-in and lasts at most 10 minutes.",
  ] },
  { title: "How long we keep it", items: [
    "You can delete your account at any time from your profile. That removes your account, posts, likes, comments and notifications, closes the squads you host and takes you out of upcoming ones.",
    "Messages, past squads and ratings stay, because they belong to other players' history too. They are no longer shown with your name.",
    "Notifications are deleted after 30 days.",
    "Accounts made with a password are deleted after 180 days without a login.",
  ] },
];

const Privacy = () => (
  <Box component="main" sx={{ maxWidth: 760, mx: "auto", px: { xs: 2, md: 4 }, py: { xs: 4, md: 7 } }}>
    <TextLink color="primary.light" component={Link} to="/">XPlayVerse home</TextLink>
    <Typography variant="h1" sx={{ mt: 3, fontSize: { xs: "2rem", md: "2.75rem" } }}>Privacy policy</Typography>
    <Typography color="text.secondary" sx={{ mt: 1.5 }}>Last updated 1 January 2027. XPlayVerse is a personal project by Atharva Dudhe.</Typography>
    {sections.map(({ title, items }) => (
      <Box component="section" key={title} sx={{ mt: 5 }}>
        <Typography variant="h3" component="h2">{title}</Typography>
        <Box component="ul" sx={{ m: 0, mt: 1.5, pl: 2.5, display: "grid", gap: 1.25, lineHeight: 1.6 }}>
          {items.map((item) => <li key={item}>{item}</li>)}
        </Box>
      </Box>
    ))}
    <Box component="section" sx={{ mt: 5 }}>
      <Typography variant="h3" component="h2">Questions</Typography>
      <Typography sx={{ mt: 1.5 }}>
        To ask about your data, or to have something removed, message <TextLink color="primary.light" href="https://www.linkedin.com/in/atharva-dudhe/">Atharva Dudhe on LinkedIn</TextLink>.
      </Typography>
    </Box>
  </Box>
);

export default Privacy;
