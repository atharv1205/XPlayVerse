export const PUBLIC_FIELDS = "name username profilePicture isVerified";

// A deleted account comes through as null.
export const publicUser = (user) =>
  user
    ? {
        _id: user._id,
        name: user.name,
        username: user.username,
        profilePicture: user.profilePicture,
        isVerified: user.isVerified,
      }
    : null;

// Only for the signed-in person's own account: this one has the email.
export const ownUser = (user) => ({
  ...publicUser(user),
  email: user.email,
  gamer: user.gamer ?? null,
  createdAt: user.createdAt,
});
