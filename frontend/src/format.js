const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const clock = (d) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// "Today 21:00", "Tomorrow 18:30", "Sat, 9 Jan 18:30", "Started 21:00"
export const startLabel = (value, now = new Date()) => {
  const date = new Date(value);
  const days = Math.round((startOfDay(date) - startOfDay(now)) / DAY);
  if (date <= now && days === 0) return `Started ${clock(date)}`;
  if (days === 0) return `Today ${clock(date)}`;
  if (days === 1) return `Tomorrow ${clock(date)}`;
  return `${date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })} ${clock(date)}`;
};

export const timeLabel = (value) => {
  const date = new Date(value);
  return startOfDay(date).getTime() === startOfDay(new Date()).getTime()
    ? clock(date)
    : `${date.toLocaleDateString([], { day: "numeric", month: "short" })} ${clock(date)}`;
};

// Value for <input type="datetime-local">, in the viewer's own time zone.
export const toLocalInput = (value) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const capital = (text = "") => text.charAt(0).toUpperCase() + text.slice(1);

// RAWG covers are full-size originals of about 1 MB. This asks RAWG for a 640 px copy.
export const smallCover = (url) =>
  url?.replace(/^(https:\/\/media\.rawg\.io\/media)\/(games|screenshots)\//, "$1/resize/640/-/$2/");

// A steady hue for a name, so a player or game without a picture keeps one colour everywhere.
export const nameHue = (name = "", from = 0, range = 360) =>
  from + ([...name].reduce((sum, c) => sum + c.charCodeAt(0) * 7, 0) % range);
