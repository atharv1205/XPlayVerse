import { Box, Typography } from "@mui/material";

// Page title, one line of help, and the page's main action on the right.
const PageHead = ({ title, text, children }) => (
  <Box className="rise" sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "flex-end", justifyContent: "space-between", mb: 3 }}>
    <Box>
      <Typography variant="h2" component="h1">{title}</Typography>
      {text && <Typography color="text.secondary" sx={{ mt: 0.5, maxWidth: 560 }}>{text}</Typography>}
    </Box>
    {children}
  </Box>
);

export default PageHead;
