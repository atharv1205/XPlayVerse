import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const FRONTEND_URL = "http://localhost:5174";

// Set before app.js loads, so a developer's own keys in .env are never used by tests.
Object.assign(process.env, {
  NODE_ENV: "test",
  JWT_SECRET: "test-secret",
  FRONTEND_URL,
  EMAIL: "",
  EMAIL_PASS: "",
  GOOGLE_CLIENT_ID: "",
  CLOUDINARY_CLOUD_NAME: "",
  RAWG_KEY: "",
  GEMINI_API_KEY: "",
  GEMINI_MODEL: "",
  PAYPAL_CLIENT_ID: "",
  PAYPAL_SECRET: "",
});

// Each test file has its own database, because node runs the files at the same time.
export const startApp = async (name) => {
  const { server, io } = await import("../app.js");
  const url = new URL(process.env.MONGO_TEST_URL || "mongodb://127.0.0.1:27017/xplayverse_test");
  url.pathname += `_${name}`;
  await mongoose.connect(url.href, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (user, method, path, body, headers = {}) => {
    const isForm = body instanceof FormData;
    const res = await fetch(base + path, {
      method,
      redirect: "manual",
      headers: {
        ...(user && { cookie: cookieOf(user) }),
        ...(body && !isForm && { "content-type": "application/json" }),
        ...headers,
      },
      body: isForm ? body : body && JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, text, body: text.startsWith("{") || text.startsWith("[") ? JSON.parse(text) : null };
  };

  const stop = async () => {
    await mongoose.connection.dropDatabase();
    await io.close();
    await mongoose.disconnect();
  };

  return { base, call, stop };
};

export const cookieOf = (user) => `token=${jwt.sign({ id: user._id }, process.env.JWT_SECRET)}`;

let count = 0;
export const makeUser = (fields = {}) => {
  count += 1;
  return mongoose.models.User.create({
    name: `Player ${count}`,
    username: `player${count}`,
    email: `player${count}@example.test`,
    password: "not-a-real-hash",
    ...fields,
  });
};

export const squadBody = (fields = {}) => ({
  game: { name: "Valorant" },
  title: "Ranked tonight",
  region: "India",
  platform: "PC",
  playstyle: "casual",
  size: 5,
  startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  ...fields,
});
