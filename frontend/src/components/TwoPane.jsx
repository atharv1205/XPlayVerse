import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Box, Button, Paper } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import socket from "../socket";
import PageHead from "./PageHead";

// List beside the conversation on desktop. On phones only one of the two shows.
const TwoPane = ({ title, text, open, backTo, backLabel, list, children }) => {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const up = () => setOffline(false);
    const down = () => setOffline(true);
    socket.on("connect", up);
    socket.on("disconnect", down);
    socket.on("connect_error", down);
    return () => {
      socket.off("connect", up);
      socket.off("disconnect", down);
      socket.off("connect_error", down);
    };
  }, []);

  return (
    // Height left over after the Shell's header, tab bar and padding.
    <Box sx={{ display: "flex", flexDirection: "column", height: { xs: "calc(100dvh - 164px - env(safe-area-inset-bottom))", md: "calc(100dvh - 80px)" }, minHeight: 420 }}>
      <Box sx={{ display: { xs: open ? "none" : "block", md: "block" } }}><PageHead title={title} text={text} /></Box>
      {offline && (
        <Alert severity="warning" sx={{ mb: 1 }} action={<Button color="inherit" size="small" onClick={() => socket.connect()}>Reconnect</Button>}>
          Chat is not connected.
        </Alert>
      )}
      <Paper variant="outlined" sx={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "280px minmax(0, 1fr)" }, gridTemplateRows: "minmax(0, 1fr)", overflow: "hidden" }}>
        <Box sx={{ display: { xs: open ? "none" : "flex", md: "flex" }, flexDirection: "column", minHeight: 0, borderRight: { md: 1 }, borderColor: { md: "divider" } }}>
          {list}
        </Box>
        <Box sx={{ display: { xs: open ? "flex" : "none", md: "flex" }, flexDirection: "column", minHeight: 0, minWidth: 0 }}>
          {open && (
            <Button component={Link} to={backTo} startIcon={<ArrowBackIcon />} sx={{ display: { md: "none" }, alignSelf: "flex-start", flexShrink: 0 }}>
              {backLabel}
            </Button>
          )}
          {children}
        </Box>
      </Paper>
    </Box>
  );
};

export default TwoPane;
