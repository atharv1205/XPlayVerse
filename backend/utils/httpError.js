// An error whose message is safe to show. The error handler in app.js sends it as { message }.
export const httpError = (status, message) => Object.assign(new Error(message), { status });
