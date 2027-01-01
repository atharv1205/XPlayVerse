import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User from '../models/User.js';

export const hasGoogle = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CALLBACK_URL);

function generateUsernameFromEmailOrName(email, name) {
  const base = (name ? name.split(' ')[0] : email.split('@')[0])
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 20);
  const suffix = Math.floor(Math.random() * 9000) + 1000;
  return `${base || 'user'}${suffix}`;
}

// Returns the account for a Google profile, or null when Google has not verified the email.
export async function findOrCreateGoogleUser(profile) {
  const photo = profile.photos?.[0]?.value || '';
  const known = await User.findOneAndUpdate({ googleId: profile.id }, { lastLogin: new Date() }, { returnDocument: 'after' });
  if (known) return known;

  const { value: email, verified } = profile.emails?.[0] ?? {};
  if (!email || !verified) return null;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return User.create({
      name: (profile.displayName || email.split('@')[0]).slice(0, 50),
      email,
      googleId: profile.id,
      profilePicture: photo,
      provider: 'google',
      username: generateUsernameFromEmailOrName(email, profile.displayName),
      lastLogin: new Date()
    });
  }

  // provider stays as it is, so an account made with a password keeps its password login.
  user.googleId = profile.id;
  user.lastLogin = new Date();
  if (!user.profilePicture) user.profilePicture = photo;
  if (!user.username) user.username = generateUsernameFromEmailOrName(email, user.name);
  return user.save();
}

export default function initGooglePassport(passport) {
  if (!hasGoogle()) return;

  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          return done(null, (await findOrCreateGoogleUser(profile)) ?? false);
        } catch (err) {
          return done(err, null);
        }
      }
    )
  );
}
