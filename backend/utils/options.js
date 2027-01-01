// The one source for these lists. The frontend reads them from GET /api/squads/options.
export const REGIONS = ["India", "Asia", "Europe", "North America", "South America", "Middle East", "Africa", "Oceania"];
export const PLATFORMS = ["PC", "PlayStation", "Xbox", "Switch", "Mobile"];
export const PLAYSTYLES = ["casual", "competitive", "learning"];
export const SKILLS = ["beginner", "intermediate", "advanced", "pro"];
export const AVAILABILITY = ["morning", "afternoon", "evening", "night"];

export const isTimeZone = (value) => {
  if (typeof value !== "string" || !value) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};
