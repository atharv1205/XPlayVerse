import { Box, Typography } from "@mui/material";

// Used for "nothing here yet" and for failed loads. children: the button that gets the person out.
const EmptyState = ({ title, text, children }) => (
  <Box className="rise" sx={{ border: 1, borderStyle: "dashed", borderColor: "divider", borderRadius: 1, px: 3, py: 6, textAlign: "center" }}>
    <Typography variant="h3" component="p">{title}</Typography>
    {text && <Typography color="text.secondary" sx={{ mt: 1, mx: "auto", maxWidth: 440 }}>{text}</Typography>}
    {children && <Box sx={{ mt: 3, display: "flex", gap: 1.5, justifyContent: "center", flexWrap: "wrap" }}>{children}</Box>}
  </Box>
);

export default EmptyState;
