import cron from "node-cron";
import User from "../models/User.js";

cron.schedule("0 0 * * *", async () => {
  console.log("Running inactive user cleanup job");

  try {
    const DAYS_180 = 180 * 24 * 60 * 60 * 1000;
    const cutoffDate = new Date(Date.now() - DAYS_180);

    const result = await User.deleteMany({
      lastLogin: { $lt: cutoffDate },
      // Google logins did not update lastLogin before, so active people can have an old date here.
      googleId: null
    });

    console.log(`Deleted ${result.deletedCount} inactive users`);
  } catch (error) {
    console.error(
      "Error while running inactive user cleanup cron job:",
      error.message
    );
  }
});
