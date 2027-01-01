import Squad from "../models/Squad.js";
import { notify } from "./notify.js";

const MINUTE = 60 * 1000;
export const REMIND_BEFORE = 30 * MINUTE;

// Reminds everyone in squads that start within the next 30 minutes, once per squad.
export const sendReminders = async (io) => {
  for (;;) {
    const now = Date.now();
    // Marking the squad in the same step as finding it means two servers never remind twice.
    const squad = await Squad.findOneAndUpdate(
      { status: "open", reminded: { $ne: true }, startsAt: { $gt: new Date(now), $lte: new Date(now + REMIND_BEFORE) } },
      { reminded: true },
      { returnDocument: "after" }
    );
    if (!squad) return;

    const minutes = Math.ceil((squad.startsAt - now) / MINUTE);
    await notify(io, squad.members, `"${squad.title}" starts in ${minutes} minute${minutes === 1 ? "" : "s"}`, `/squads/${squad._id}`);
  }
};
