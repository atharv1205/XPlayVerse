import { startTransition, useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, TextField, Typography } from "@mui/material";
import api, { errorText } from "../../api";
import { useAuth } from "../../auth";
import { useToast } from "../../toast";
import GamerForm from "./GamerForm";
import PlayerView from "./PlayerView";

const DeleteAccount = ({ onClose }) => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (typed !== user.username) return;
    setBusy(true);
    try {
      await api.delete(`/users/${user._id}`);
      // Both in one transition, otherwise the login guard sees no user while still on /profile.
      startTransition(() => {
        setUser(null);
        navigate("/", { replace: true });
      });
    } catch (err) {
      setError(errorText(err, "Could not delete your account."));
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="delete-account-title">
      <Box component="form" onSubmit={submit}>
        <DialogTitle id="delete-account-title" variant="h3" component="h2">Delete your account?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2, overflowWrap: "anywhere" }}>
            Your account, your posts and your squads are deleted for good. Type {user.username} to confirm.
          </DialogContentText>
          <TextField autoFocus label="Username" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" error={Boolean(error)} helperText={error || undefined} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" color="error" loading={busy} disabled={typed !== user.username}>Delete account</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

const Profile = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [record, setRecord] = useState();
  const [recordError, setRecordError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadRecord = useCallback(async () => {
    setRecordError("");
    try {
      const { data } = await api.get(`/users/${user._id}`);
      setRecord(data.stats);
    } catch (err) {
      setRecordError(errorText(err, "Could not load your record."));
    }
  }, [user._id]);

  useEffect(() => {
    loadRecord();
  }, [loadRecord]);

  const edit = (open) => setParams(open ? { edit: "1" } : {}, { replace: true });

  return (
    <>
      <PlayerView
        player={user}
        own
        record={record}
        recordError={recordError}
        onRetry={loadRecord}
        actions={
          <>
            <Button variant="contained" onClick={() => edit(true)}>Edit profile</Button>
            {!user.isVerified && <Button variant="outlined" component={Link} to="/verify">Get verified</Button>}
          </>
        }
      >
        <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }}>Email (private, only you see it): {user.email}</Typography>
      </PlayerView>

      <Box sx={{ mt: 6, pt: 2, borderTop: 1, borderColor: "divider" }}>
        <Button color="error" onClick={() => setDeleting(true)}>Delete account</Button>
      </Box>

      {params.get("edit") === "1" && (
        <GamerForm onClose={() => edit(false)} onSaved={() => { edit(false); toast("Profile saved"); }} />
      )}
      {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
    </>
  );
};

export default Profile;
