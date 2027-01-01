import { useEffect, useState } from "react";
import { Autocomplete, TextField } from "@mui/material";
import api from "../api";

// Free typing is allowed: new games are not always in the catalogue.
// value and onChange use { name, image }.
const GamePicker = ({ value, onChange, label = "Game", ...props }) => {
  const [options, setOptions] = useState([]);
  const name = value?.name || "";

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const path = name.trim() ? `/games/search?q=${encodeURIComponent(name.trim())}` : "/games/trending";
        const { data } = await api.get(path, { signal: controller.signal });
        setOptions(data.games);
      } catch {
        // Suggestions are a bonus; typing still works without them.
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [name]);

  return (
    <Autocomplete
      freeSolo
      options={options}
      filterOptions={(x) => x}
      getOptionLabel={(o) => (typeof o === "string" ? o : o.name)}
      getOptionKey={(o) => o.id ?? o}
      inputValue={name}
      onInputChange={(_, text, reason) => {
        if (reason === "input") onChange({ name: text, image: "" });
        if (reason === "clear") onChange({ name: "", image: "" });
      }}
      onChange={(_, o) => o && typeof o === "object" && onChange({ name: o.name, image: o.background_image || "" })}
      renderInput={(params) => <TextField {...params} label={label} {...props} />}
    />
  );
};

export default GamePicker;
