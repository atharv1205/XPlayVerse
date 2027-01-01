import { MenuItem, TextField } from "@mui/material";
import { capital } from "../format";

// A select over a list of plain strings. anyLabel adds an empty choice at the top.
const Pick = ({ options, anyLabel, value, onChange, ...props }) => (
  <TextField select value={options.includes(value) ? value : ""} onChange={(e) => onChange(e.target.value)} {...props}
    slotProps={anyLabel ? { select: { displayEmpty: true }, inputLabel: { shrink: true } } : undefined}>
    {anyLabel && <MenuItem value="">{anyLabel}</MenuItem>}
    {options.map((o) => <MenuItem key={o} value={o}>{capital(o)}</MenuItem>)}
  </TextField>
);

export default Pick;
