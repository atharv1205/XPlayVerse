// Signups waiting for their code, by email.
// shortcut: kept in this process, move to MongoDB when the backend runs as more than one instance.
export const otpStore = new Map();

export const clearExpiredOtps = () => {
  for (const [email, record] of otpStore) {
    if (record.expiresAt < Date.now()) otpStore.delete(email);
  }
};
