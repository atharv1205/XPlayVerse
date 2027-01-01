import cron from "node-cron";
import { keepDemoData } from "../utils/demoData.js";

export const refreshDemo = async () => {
  if (process.env.DEMO_DATA !== "true") return;
  try {
    await keepDemoData();
  } catch (error) {
    console.error("Error while refreshing the demo data:", error.message);
  }
};

cron.schedule("0 * * * *", refreshDemo, { noOverlap: true });
