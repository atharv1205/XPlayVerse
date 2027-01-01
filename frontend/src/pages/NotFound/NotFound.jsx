import { Link } from "react-router-dom";
import { Box, Button } from "@mui/material";
import EmptyState from "../../components/EmptyState";

const NotFound = () => (
  <Box component="main" sx={{ minHeight: "100dvh", display: "grid", alignContent: "center", p: 2 }}>
    <EmptyState title="Page not found" text="This address does not lead anywhere.">
      <Button variant="contained" component={Link} to="/squads">See open squads</Button>
    </EmptyState>
  </Box>
);

export default NotFound;
