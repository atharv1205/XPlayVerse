import { Box } from "@mui/material";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const markdownSx = {
  overflowWrap: "anywhere",
  "& > :first-of-type": { mt: 0 },
  "& > :last-child": { mb: 0 },
  "& h1, & h2, & h3, & h4, & h5, & h6": { fontSize: "1.1rem", lineHeight: 1.3, mt: 2, mb: 1 },
  "& a": { color: "primary.light" },
  "& img": { maxWidth: "100%" },
  "& pre, & table": { display: "block", maxWidth: "100%", overflowX: "auto" },
  "& blockquote": { m: 0, pl: 2, borderLeft: 3, borderColor: "divider", color: "text.secondary" },
};

const newTabLink = ({ href, title, children }) => (
  <a href={href} title={title} target="_blank" rel="noopener noreferrer">{children}</a>
);

// Text written by players or by the AI.
const Markdown = ({ children }) => (
  <Box sx={markdownSx}>
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: newTabLink }}>{children}</ReactMarkdown>
  </Box>
);

export default Markdown;
