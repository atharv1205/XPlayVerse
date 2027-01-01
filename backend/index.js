import mongoose from "mongoose";
import { server } from "./app.js";
import "./cron/deleteInactiveUsers.js";
import "./cron/squadReminders.js";
import "./cron/keepAwake.js";
import { refreshDemo } from "./cron/demoData.js";

const missing = ["JWT_SECRET", "FRONTEND_URL", "URL"].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Cannot start. Set ${missing.join(", ")} in backend/.env (see backend/.env.example).`);
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

mongoose
  .connect(process.env.URL)
  .then(() => {
    console.log("Database Connected!");
    server.listen(PORT, () => {
      console.log(`Server running on PORT: ${PORT}`);
    });
    refreshDemo();
  })
  .catch((err) => {
    console.error("Database Connection Failed:", err.message);
    process.exit(1);
  });
