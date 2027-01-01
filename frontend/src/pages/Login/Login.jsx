import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert, Box, Button, Divider, Link as MuiLink, TextField, Typography } from "@mui/material";
import GoogleIcon from "@mui/icons-material/Google";
import api, { BACKEND_URL, errorText } from "../../api";
import { safeNext, useAuth } from "../../auth";
import AuthLayout from "../../components/AuthLayout";

const redirectErrors = {
  oauth_failed: "Google sign-in did not finish. Please try again.",
  no_user: "Google did not return an account. Try again or use your email.",
  server: "We could not sign you in. Please try again.",
};

const Login = () => {
  const { user, loading, refresh } = useAuth();
  const { search } = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState(redirectErrors[new URLSearchParams(search).get("error")] || "");

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  if (!loading && user) return <Navigate to={safeNext(search)} replace />;

  const field = (name) => ({ name, required: true, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/users/login", form);
      if (await refresh()) return navigate(safeNext(search), { replace: true });
      setError("You were logged in, but the session was not saved. Allow cookies for this site and try again.");
    } catch (err) {
      if (err.response?.status === 429) setWait(parseInt(err.response.headers["retry-after"], 10) || 300);
      setError(errorText(err, "Could not log in. Check your connection and try again."));
    }
    setBusy(false);
  };

  const google = () => {
    sessionStorage.setItem("next", safeNext(search));
    window.location.assign(`${BACKEND_URL}/api/auth/google`);
  };

  return (
    <AuthLayout title="Log in" text="Find people to play with tonight.">
      <Box component="form" onSubmit={submit} sx={{ display: "grid", gap: 2 }}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField {...field("email")} type="email" label="Email" autoComplete="username" />
        <TextField {...field("password")} type="password" label="Password" autoComplete="current-password" />
        <Button type="submit" variant="contained" loading={busy} disabled={wait > 0}>
          {wait > 0 ? `Try again in ${wait}s` : "Log in"}
        </Button>
        <Divider>or</Divider>
        <Button variant="outlined" startIcon={<GoogleIcon />} onClick={google}>Continue with Google</Button>
        <Typography color="text.secondary">
          New here? <MuiLink component={Link} to={`/signup${search}`} color="primary.light">Create an account</MuiLink>
        </Typography>
      </Box>
    </AuthLayout>
  );
};

export default Login;
