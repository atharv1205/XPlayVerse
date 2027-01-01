import { useState } from "react";
import { Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, Switch, TextField, Typography, useMediaQuery } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import api, { errorText } from "../../api";
import { useAuth } from "../../auth";
import useOptions from "../../useOptions";
import { capital } from "../../format";
import GamePicker from "../../components/GamePicker";
import Pick from "../../components/Pick";

const MAX_GAMES = 12;
const MAX_LANGUAGES = 5;

const Chips = ({ id, label, options, value, onChange }) => (
  <Box role="group" aria-labelledby={id} className="wide">
    <Typography id={id} sx={{ fontWeight: 600, mb: 1 }}>{label}</Typography>
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {options.map((option) => {
        const on = value.includes(option);
        return (
          <Chip key={option} label={capital(option)} color={on ? "primary" : "default"} variant={on ? "filled" : "outlined"} aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== option) : [...value, option])} />
        );
      })}
    </Box>
  </Box>
);

const GamerForm = ({ onClose, onSaved }) => {
  const { user, setUser } = useAuth();
  const gamer = user.gamer || {};
  const options = useOptions();
  const phone = useMediaQuery((t) => t.breakpoints.down("sm"));

  const [form, setForm] = useState({
    name: user.name || "",
    username: user.username || "",
    bio: gamer.bio || "",
    region: gamer.region || "",
    timeZone: gamer.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    languages: gamer.languages?.join(", ") || "",
    platforms: gamer.platforms || [],
    playstyle: gamer.playstyle || "",
    mic: Boolean(gamer.mic),
    availability: gamer.availability || [],
    games: gamer.games || [],
  });
  const [game, setGame] = useState({ name: "", image: "" });
  const [skill, setSkill] = useState("intermediate");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError("");
  };
  const text = (key) => ({ value: form[key], onChange: (e) => set(key)(e.target.value) });

  const languages = form.languages.split(",").map((l) => l.trim()).filter(Boolean);
  const tooMany = languages.length > MAX_LANGUAGES;
  const usernameError = /username/i.test(error) ? error : "";

  const withPickedGame = () => {
    const name = game.name.trim();
    const listed = form.games.some((g) => g.name.toLowerCase() === name.toLowerCase());
    if (!name || listed || form.games.length >= MAX_GAMES) return form.games;
    return [...form.games, { name, image: game.image, skill }];
  };

  const addGame = () => {
    set("games")(withPickedGame());
    setGame({ name: "", image: "" });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (tooMany) return;
    setSaving(true);
    setError("");
    const { name, username, ...rest } = form;
    try {
      const { data } = await api.put(`/users/${user._id}`, {
        name,
        username,
        // A game typed but not yet added is still saved. Empty choices are left out.
        gamer: { ...rest, languages, games: withPickedGame(), region: rest.region || undefined, playstyle: rest.playstyle || undefined },
      });
      setUser(data);
      onSaved();
    } catch (err) {
      setError(errorText(err, "Could not save your profile."));
      setSaving(false);
    }
  };

  const zones = Intl.supportedValuesOf("timeZone");

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" fullScreen={phone} aria-labelledby="gamer-form-title">
      <Box component="form" onSubmit={submit} sx={{ display: "contents" }}>
        <DialogTitle id="gamer-form-title" variant="h3" component="h2">Edit profile</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, alignContent: "start", "& > .wide": { gridColumn: "1 / -1" } }}>
          <TextField required label="Name" autoComplete="name" {...text("name")} sx={{ mt: 1 }} />
          <TextField required label="Username" autoComplete="username" {...text("username")} sx={{ mt: { sm: 1 } }} error={Boolean(usernameError)} helperText={usernameError || undefined} />
          <TextField className="wide" multiline minRows={2} label="About you" {...text("bio")} slotProps={{ htmlInput: { maxLength: 280 } }} />
          <Pick label="Region" anyLabel="Not set" options={options.regions} value={form.region} onChange={set("region")} />
          <Autocomplete disableClearable options={zones.includes(form.timeZone) ? zones : [form.timeZone, ...zones]} value={form.timeZone}
            onChange={(_, zone) => set("timeZone")(zone)} renderInput={(props) => <TextField {...props} label="Time zone" />} />
          <TextField label="Languages" placeholder="English, Hindi" {...text("languages")} error={tooMany} helperText={tooMany ? "Keep it to 5 languages." : "Separate with commas, up to 5"} />
          <Pick label="Playstyle" anyLabel="Not set" options={options.playstyles} value={form.playstyle} onChange={set("playstyle")} />
          <Chips id="platforms-label" label="Platforms" options={options.platforms} value={form.platforms} onChange={set("platforms")} />
          <Chips id="availability-label" label="When you usually play" options={options.availability} value={form.availability} onChange={set("availability")} />
          <FormControlLabel className="wide" control={<Switch checked={form.mic} onChange={(e) => set("mic")(e.target.checked)} />} label="I use a mic" />

          <Box role="group" aria-labelledby="games-label" className="wide">
            <Typography id="games-label" sx={{ fontWeight: 600, mb: 1 }}>Games ({form.games.length} of {MAX_GAMES})</Typography>
            {form.games.map((g) => (
              <Box key={g.name} sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.5, borderTop: 1, borderColor: "divider" }}>
                <Typography sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{g.name}</Typography>
                <Typography color="text.secondary">{capital(g.skill)}</Typography>
                <IconButton aria-label={`Remove ${g.name}`} onClick={() => set("games")(form.games.filter((other) => other !== g))}><CloseIcon fontSize="small" /></IconButton>
              </Box>
            ))}
            {form.games.length < MAX_GAMES && (
              <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1, mt: 1 }}>
                <Box sx={{ flex: 1, minWidth: 0 }} onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  addGame();
                }}>
                  <GamePicker value={game} onChange={setGame} />
                </Box>
                <Pick label="Skill" options={options.skills} value={skill} onChange={setSkill} sx={{ width: { sm: 160 } }} />
                <Button variant="outlined" disabled={!game.name.trim()} onClick={addGame}>Add</Button>
              </Box>
            )}
          </Box>
          {error && !usernameError && <Alert className="wide" severity="error">{error}</Alert>}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          {usernameError && <Typography color="error" role="alert" sx={{ mr: "auto" }}>Check the username.</Typography>}
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" loading={saving}>Save</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

export default GamerForm;
