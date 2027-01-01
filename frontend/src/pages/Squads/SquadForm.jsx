import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Switch, TextField, Typography, useMediaQuery } from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import api, { errorText } from "../../api";
import { useAuth } from "../../auth";
import useOptions from "../../useOptions";
import { toLocalInput } from "../../format";
import GamePicker from "../../components/GamePicker";
import Pick from "../../components/Pick";

const inAnHour = () => {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  date.setMinutes(Math.ceil(date.getMinutes() / 15) * 15, 0, 0);
  return toLocalInput(date);
};

const SquadForm = ({ gameName, onClose }) => {
  const { user } = useAuth();
  const gamer = user.gamer || {};
  const options = useOptions();
  const navigate = useNavigate();
  const phone = useMediaQuery((t) => t.breakpoints.down("sm"));

  const [form, setForm] = useState({
    game: { name: gameName, image: "" },
    title: "",
    description: "",
    region: gamer.region || "",
    platform: gamer.platforms?.[0] || "",
    playstyle: gamer.playstyle || "casual",
    skill: "any",
    mic: false,
    size: 4,
    startsAt: inAnHour(),
  });
  const [idea, setIdea] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const fillFromIdea = async () => {
    setParsing(true);
    setError("");
    try {
      const { data } = await api.post("/ai/parse-squad", { text: idea, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      const found = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null));
      if (found.game) found.game = { name: found.game, image: "" };
      if (found.startsAt) found.startsAt = toLocalInput(found.startsAt);
      setForm((f) => ({ ...f, ...found }));
    } catch (err) {
      setError(errorText(err, "Could not read that. Fill in the form below instead."));
    } finally {
      setParsing(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/squads", { ...form, size: Number(form.size), startsAt: new Date(form.startsAt).toISOString() });
      navigate(`/squads/${data._id}`);
    } catch (err) {
      setError(errorText(err, "Could not post the squad."));
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" fullScreen={phone} aria-labelledby="squad-form-title">
      <Box component="form" onSubmit={submit} sx={{ display: "contents" }}>
        <DialogTitle id="squad-form-title" variant="h3" component="h2">Post a squad</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, gridTemplateColumns: { sm: "1fr 1fr" }, "& > .wide": { gridColumn: "1 / -1" } }}>
          <Box className="wide" sx={{ bgcolor: "raised.main", borderRadius: 1, p: 2 }}>
            <Typography sx={{ fontWeight: 600, mb: 1 }}>Describe it and let AI fill the form</Typography>
            <Box sx={{ display: "flex", gap: 1, flexDirection: { xs: "column", sm: "row" } }}>
              <TextField value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Chill Valorant tonight at 9, need 2 more, India"
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (idea.trim() && !parsing) fillFromIdea();
                }}
                slotProps={{ htmlInput: { maxLength: 300, "aria-label": "Describe your squad" } }} />
              <Button variant="outlined" startIcon={<AutoAwesomeIcon />} disabled={!idea.trim()} loading={parsing} onClick={fillFromIdea} sx={{ flexShrink: 0 }}>Fill form</Button>
            </Box>
          </Box>
          {error && <Alert className="wide" severity="error">{error}</Alert>}
          <Box className="wide"><GamePicker required value={form.game} onChange={set("game")} /></Box>
          <TextField className="wide" required label="Title" placeholder="Need 2 for ranked" value={form.title} onChange={(e) => set("title")(e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />
          <TextField required type="datetime-local" label="Starts" value={form.startsAt} onChange={(e) => set("startsAt")(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField required type="number" label="Squad size" helperText="Counting you" value={form.size} onChange={(e) => set("size")(e.target.value)} slotProps={{ htmlInput: { min: 2, max: 10 } }} />
          <Pick required label="Region" options={options.regions} value={form.region} onChange={set("region")} />
          <Pick required label="Platform" options={options.platforms} value={form.platform} onChange={set("platform")} />
          <Pick required label="Playstyle" options={options.playstyles} value={form.playstyle} onChange={set("playstyle")} />
          <Pick required label="Skill" options={["any", ...options.skills]} value={form.skill} onChange={set("skill")} />
          <TextField className="wide" multiline minRows={2} label="Anything else? (optional)" value={form.description} onChange={(e) => set("description")(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} />
          <FormControlLabel className="wide" control={<Switch checked={form.mic} onChange={(e) => set("mic")(e.target.checked)} />} label="Mic needed" />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" loading={saving}>Post squad</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

export default SquadForm;
