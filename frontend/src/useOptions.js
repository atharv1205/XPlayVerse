import { useEffect, useState } from "react";
import api from "./api";

const empty = { regions: [], platforms: [], playstyles: [], skills: [], availability: [] };
let request;

// The lists of regions, platforms and so on live in the backend. They are fetched once per visit.
const useOptions = () => {
  const [options, setOptions] = useState(empty);

  useEffect(() => {
    let active = true;
    request ??= api.get("/squads/options").then((res) => res.data);
    request.then(
      (data) => active && setOptions(data),
      () => (request = undefined)
    );
    return () => (active = false);
  }, []);

  return options;
};

export default useOptions;
