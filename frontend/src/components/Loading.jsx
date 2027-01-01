import { Box, CircularProgress } from "@mui/material";

const Loading = ({ label = "Loading" }) => (
  <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
    <CircularProgress size={32} aria-label={label} />
  </Box>
);

export default Loading;
