import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Alert, Avatar, Box, Button, Link as MuiLink, TextField, Typography } from "@mui/material";
import api, { errorText } from "../../api";
import { safeNext, useAuth } from "../../auth";
import { useToast } from "../../toast";
import AuthLayout from "../../components/AuthLayout";

const MAX_PICTURE = 5 * 1024 * 1024;

const Signup = () => {
  const { refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { search } = useLocation();

  const [form, setForm] = useState({ name: "", username: "", email: "", password: "" });
  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState("");
  const [pictureError, setPictureError] = useState("");
  const [step, setStep] = useState("details");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // The server says in words which field it rejected, so show its message under that field.
  const field = (name) => {
    const rejected = error.toLowerCase().includes(name === "username" ? "username" : `${name} `);
    return {
      name,
      required: true,
      value: form[name],
      onChange: (e) => {
        setForm({ ...form, [name]: e.target.value });
        setError("");
      },
      error: rejected,
      helperText: rejected ? error : undefined,
    };
  };

  const choosePicture = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setPictureError("Choose an image file.");
    if (file.size > MAX_PICTURE) return setPictureError("That picture is over 5 MB. Choose a smaller one.");
    setPictureError("");
    setPicture(file);
    setPreview(URL.createObjectURL(file));
  };

  const sendCode = async () => {
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    if (picture) data.append("profilePicture", picture);

    setBusy(true);
    setError("");
    try {
      await api.post("/users/signup", data);
      setStep("code");
      setOtp("");
      setWait(30);
      toast(`Code sent to ${form.email}`);
    } catch (err) {
      setError(errorText(err, "Could not send the code. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/users/signup/verify-otp", { email: form.email, otp: otp.trim() });
    } catch (err) {
      setError(errorText(err, "Could not check the code. Please try again."));
      setBusy(false);
      return;
    }

    try {
      await api.post("/users/login", { email: form.email, password: form.password });
      if (!(await refresh())) throw new Error("No session");
      navigate(new URLSearchParams(search).get("next") ? safeNext(search) : "/profile?edit=1", { replace: true });
    } catch {
      toast("Your account is ready. Log in to continue.", "info");
      navigate(`/login${search}`);
    }
  };

  const submitDetails = (e) => {
    e.preventDefault();
    sendCode();
  };

  if (step === "code") {
    return (
      <AuthLayout title="Enter your code" text={`We sent a code to ${form.email}. It works for 5 minutes.`}>
        <Box component="form" onSubmit={verify} sx={{ display: "grid", gap: 2 }}>
          <TextField required autoFocus label="Code" value={otp} onChange={(e) => setOtp(e.target.value)}
            autoComplete="one-time-code" error={Boolean(error)} helperText={error || undefined}
            slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 6 } }} />
          <Button type="submit" variant="contained" loading={busy}>Create account</Button>
          <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1 }}>
            <Button disabled={busy} onClick={() => { setStep("details"); setError(""); }}>Change details</Button>
            <Button disabled={busy || wait > 0} onClick={sendCode}>
              {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
            </Button>
          </Box>
        </Box>
      </AuthLayout>
    );
  }

  const fieldShown = ["name", "username", "email", "password"].some((name) => field(name).error);

  return (
    <AuthLayout title="Create your account" text="Set up a player, then join a squad.">
      <Box component="form" onSubmit={submitDetails} sx={{ display: "grid", gap: 2 }}>
        {error && !fieldShown && <Alert severity="error">{error}</Alert>}
        <TextField {...field("name")} label="Name" autoComplete="name" />
        <TextField {...field("username")} label="Username" autoComplete="username" />
        <TextField {...field("email")} type="email" label="Email" autoComplete="email" />
        <TextField {...field("password")} type="password" label="Password" autoComplete="new-password" />
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Avatar variant="rounded" src={preview || undefined} alt={preview ? "Your picture" : ""} sx={{ width: 56, height: 56, bgcolor: "raised.main", color: "text.secondary" }} />
          <Box>
            <Button component="label" variant="outlined" size="small">
              {picture ? "Change picture" : "Add a picture"}
              <Box component="input" type="file" accept="image/*" onChange={choosePicture} sx={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />
            </Button>
            <Typography color={pictureError ? "error" : "text.secondary"} role={pictureError ? "alert" : undefined} sx={{ fontSize: "0.85rem", mt: 0.5 }}>
              {pictureError || "Optional, up to 5 MB"}
            </Typography>
          </Box>
        </Box>
        <Button type="submit" variant="contained" loading={busy}>Send code</Button>
        <Typography color="text.secondary">
          Have an account? <MuiLink component={Link} to={`/login${search}`} color="primary.light">Log in</MuiLink>
        </Typography>
      </Box>
    </AuthLayout>
  );
};

export default Signup;
