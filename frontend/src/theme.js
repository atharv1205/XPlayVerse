import { createTheme } from "@mui/material/styles";

const line = "#322A47";
const display = '"Chakra Petch", "Barlow", sans-serif';

const theme = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#0E0B16", paper: "#171322" },
    raised: { main: "#211B31" },
    primary: { main: "#6C5CE7", light: "#A79BFF", dark: "#5443D6", contrastText: "#FFFFFF" },
    // Lime means one thing: an open seat, or the action that takes it.
    seat: { main: "#C8F751", dark: "#B4E33C", contrastText: "#171322" },
    error: { main: "#FF7A88" },
    verified: { main: "#4FC3F7" },
    text: { primary: "#F1EEF8", secondary: "#A9A1BF" },
    divider: line,
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Barlow", "Segoe UI", sans-serif',
    fontSize: 15,
    h1: { fontFamily: display, fontWeight: 700, fontSize: "clamp(2.4rem, 6vw, 4.25rem)", lineHeight: 1.05, textWrap: "balance" },
    h2: { fontFamily: display, fontWeight: 700, fontSize: "clamp(1.7rem, 3vw, 2.25rem)", lineHeight: 1.15, textWrap: "balance" },
    h3: { fontFamily: display, fontWeight: 600, fontSize: "1.2rem", lineHeight: 1.3 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: "none" }, outlined: { borderColor: line } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      variants: [
        // The brand purple is too dark for text on this background.
        { props: { color: "primary", variant: "text" }, style: { color: "#A79BFF" } },
        { props: { color: "primary", variant: "outlined" }, style: { color: "#A79BFF", borderColor: "#5B4FA8" } },
      ],
      styleOverrides: {
        root: {
          minHeight: 42, paddingInline: 18,
          transition: "background-color .2s, border-color .2s, box-shadow .25s, color .2s, transform .15s",
          "&:active": { transform: "scale(.97)" },
        },
        contained: ({ ownerState, theme: t }) => ({
          "&:hover": { boxShadow: `0 6px 24px -8px ${(t.palette[ownerState.color] ?? t.palette.primary).main}` },
        }),
        sizeSmall: { minHeight: 34, paddingInline: 12 },
      },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 6, fontWeight: 500 } } },
    MuiTextField: { defaultProps: { size: "small", fullWidth: true } },
    MuiDialog: { styleOverrides: { paper: { border: `1px solid ${line}` } } },
  },
});

export default theme;
