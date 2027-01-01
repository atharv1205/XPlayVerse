import jwt from "jsonwebtoken";

const cookieOptions = () => {
  const production = process.env.NODE_ENV === "production";
  return { httpOnly: true, secure: production, sameSite: production ? "none" : "lax", path: "/" };
};

export const startSession = (res, user) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
};

export const endSession = (res) => res.clearCookie("token", cookieOptions());
