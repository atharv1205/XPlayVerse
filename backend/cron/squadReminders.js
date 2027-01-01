import cron from "node-cron";
import { io } from "../app.js";
import { sendReminders } from "../utils/sendReminders.js";

cron.schedule("* * * * *", async () => {
  try {
    await sendReminders(io);
  } catch (error) {
    console.error("Error while sending squad reminders:", error.message);
  }
});
