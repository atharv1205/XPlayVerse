// The production cookie is sameSite "none", so browsers also send it from other sites.
export const isOtherSite = (origin) => Boolean(origin) && origin !== process.env.FRONTEND_URL;

export const checkOrigin = (req, res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && isOtherSite(req.headers.origin)) {
    return res.status(403).json({ message: "This request came from another site" });
  }
  next();
};
