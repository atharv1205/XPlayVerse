import { rateLimit } from "express-rate-limit";

const limiter = (minutes, max, what, options) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    max,
    message: { message: `Too many ${what}. Please try again in a few minutes.` },
    standardHeaders: true,
    legacyHeaders: false,
    ...options,
  });

// These two run after authMiddleware, so they count per person and not per network.
const perUser = { keyGenerator: (req) => req.user.id };

export const loginLimiter = limiter(5, 5, "login attempts", { skipSuccessfulRequests: true });
export const signupLimiter = limiter(15, 10, "signup attempts");
export const verifyLimiter = limiter(15, 20, "codes tried");
export const gameSearchLimiter = limiter(1, 60, "searches");
export const aiLimiter = limiter(10, 30, "AI requests", perUser);
export const roomLimiter = limiter(10, 10, "new rooms", perUser);
