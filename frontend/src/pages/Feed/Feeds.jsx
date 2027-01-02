import { useEffect, useRef, useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Paper, Skeleton, TextField, Typography } from "@mui/material";
import AddPhotoAlternateIcon from "@mui/icons-material/AddPhotoAlternate";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import api, { errorText } from "../../api";
import { useAuth } from "../../auth";
import { seen } from "../../seen";
import { useToast } from "../../toast";
import { timeLabel } from "../../format";
import PageHead from "../../components/PageHead";
import EmptyState from "../../components/EmptyState";
import Markdown from "../../components/Markdown";
import PlayerName from "../../components/PlayerName";
import SquadCard from "../../components/SquadCard";

const PAGE = 20;
const MAX_IMAGE = 5 * 1024 * 1024;

const Composer = ({ disabled, onPosted }) => {
  const toast = useToast();
  const [caption, setCaption] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const picker = useRef(null);

  useEffect(() => {
    if (!image) return setPreview("");
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const pick = (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // so the same file can be chosen again after removing it
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Choose an image file.", "error");
    if (file.size > MAX_IMAGE) return toast("Images must be 5 MB or smaller.", "error");
    setImage(file);
  };

  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append("caption", caption.trim());
    if (image) form.append("image", image);
    setBusy(true);
    try {
      const { data } = await api.post("/posts", form);
      onPosted(data);
      setCaption("");
      setImage(null);
    } catch (err) {
      toast(errorText(err, "Could not publish your post."), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper component="form" variant="outlined" onSubmit={submit} sx={{ p: 2, mb: 3 }}>
      <TextField multiline minRows={3} label="Write a post" helperText="Markdown works here." value={caption} onChange={(e) => setCaption(e.target.value)} />
      {preview && (
        <Box sx={{ position: "relative", mt: 1.5 }}>
          <Box component="img" src={preview} alt="Selected image preview" sx={{ display: "block", width: "100%", maxHeight: 320, objectFit: "contain", borderRadius: 1, bgcolor: "raised.main" }} />
          <IconButton aria-label="Remove image" onClick={() => setImage(null)} disabled={busy} sx={{ position: "absolute", top: 8, right: 8, bgcolor: "background.paper", "&:hover": { bgcolor: "raised.main" } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      )}
      <input ref={picker} type="file" accept="image/*" hidden onChange={pick} />
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, mt: 1.5 }}>
        <Button startIcon={<AddPhotoAlternateIcon />} onClick={() => picker.current.click()} disabled={busy}>Add image</Button>
        <Button type="submit" variant="contained" disabled={disabled || busy || (!caption.trim() && !image)}>{busy ? "Posting" : "Post"}</Button>
      </Box>
    </Paper>
  );
};

const Post = ({ post, userId, onChange, onDelete }) => {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const liking = useRef(false);

  const likes = post.likes || [];
  const comments = post.comments || [];
  const liked = likes.includes(userId);
  const withMyLike = (list, on) => [...list.filter((id) => id !== userId), ...(on ? [userId] : [])];

  const toggleLike = async () => {
    if (liking.current) return;
    liking.current = true;
    onChange(post._id, (p) => ({ ...p, likes: withMyLike(p.likes || [], !liked) }));
    try {
      const { data } = await api.post(`/posts/${post._id}/like`);
      onChange(post._id, (p) => ({ ...p, likes: data.likes }));
    } catch (err) {
      onChange(post._id, (p) => ({ ...p, likes: withMyLike(p.likes || [], liked) }));
      toast(errorText(err, "Could not save your like."), "error");
    } finally {
      liking.current = false;
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const { data } = await api.post(`/posts/${post._id}/comment`, { text: text.trim() });
      onChange(post._id, (p) => ({ ...p, comments: data.comments }));
      setText("");
    } catch (err) {
      toast(errorText(err, "Could not add your comment."), "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <Paper component="article" className="rise" variant="outlined" sx={{ p: 2 }}>
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1, mb: 1.5 }}>
        <PlayerName user={post.userId} size={40}>
          <Typography color="text.secondary" sx={{ fontSize: "0.85rem" }}>{timeLabel(post.createdAt)}</Typography>
        </PlayerName>
        {post.userId?._id === userId && (
          <IconButton aria-label="Delete post" onClick={() => onDelete(post)}><DeleteOutlineIcon fontSize="small" /></IconButton>
        )}
      </Box>
      {post.caption && <Markdown>{post.caption}</Markdown>}
      {post.image && (
        <Box component="img" src={post.image} alt="Image attached to this post" loading="lazy" sx={{ display: "block", width: "100%", maxHeight: 520, objectFit: "contain", borderRadius: 1, bgcolor: "raised.main", mt: 1.5 }} />
      )}
      {post.squad && <Box sx={{ mt: 1.5 }}><SquadCard squad={post.squad} /></Box>}
      <Box sx={{ display: "flex", gap: 1, mt: 1.5 }}>
        <Button size="small" aria-pressed={liked} aria-label={`Like, ${likes.length} so far`} onClick={toggleLike} startIcon={liked ? <FavoriteIcon /> : <FavoriteBorderIcon />} sx={{ color: liked ? "primary.light" : "text.secondary", "& svg": { transition: "transform .3s cubic-bezier(.3,1.8,.5,1)" }, "&:active svg": { transform: "scale(.6)" } }}>
          {likes.length}
        </Button>
        <Button size="small" aria-expanded={open} onClick={() => setOpen(!open)} startIcon={<ChatBubbleOutlineIcon />} sx={{ color: "text.secondary" }}>
          {comments.length} comment{comments.length === 1 ? "" : "s"}
        </Button>
      </Box>
      {open && (
        <Box sx={{ borderTop: 1, borderColor: "divider", mt: 1, pt: 1.5, display: "flex", flexDirection: "column", gap: 1.5 }}>
          {comments.map((c) => (
            <PlayerName key={c._id} user={c.userId} size={28}>
              <Typography sx={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{c.text}</Typography>
            </PlayerName>
          ))}
          <Box component="form" onSubmit={addComment}>
            <TextField placeholder="Add a comment, then press Enter" value={text} onChange={(e) => setText(e.target.value)} slotProps={{ htmlInput: { "aria-label": "Comment", enterKeyHint: "send" } }} />
          </Box>
        </Box>
      )}
    </Paper>
  );
};

const Feeds = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [posts, setPosts] = useState(() => seen.get("/posts"));
  const [cursor, setCursor] = useState(null); // createdAt to load older posts from, null at the end
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [doomed, setDoomed] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const nextCursor = (page) => (page.length === PAGE ? page[page.length - 1].createdAt : null);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api.get("/posts", { signal: controller.signal })
      .then(({ data }) => {
        setPosts(data);
        setCursor(nextCursor(data));
      })
      .catch((err) => !controller.signal.aborted && setError(errorText(err, "Could not load the feed.")));
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (posts) seen.set("/posts", posts.slice(0, PAGE));
  }, [posts]);

  const loadOlder = async () => {
    setLoadingOlder(true);
    try {
      const { data } = await api.get("/posts", { params: { before: cursor } });
      setPosts((prev) => [...prev, ...data]);
      setCursor(nextCursor(data));
    } catch (err) {
      toast(errorText(err, "Could not load older posts."), "error");
    } finally {
      setLoadingOlder(false);
    }
  };

  const change = (id, update) => setPosts((prev) => prev.map((p) => (p._id === id ? update(p) : p)));

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/posts/${doomed._id}`);
      setPosts((prev) => prev.filter((p) => p._id !== doomed._id));
      setDoomed(null);
      toast("Post deleted");
    } catch (err) {
      toast(errorText(err, "Could not delete the post."), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 680, mx: "auto" }}>
      <PageHead title="Feed" text="Clips, wins and squads from other players." />
      <Composer disabled={!posts} onPosted={(post) => setPosts((prev) => prev && [post, ...prev])} />

      {error ? (
        <EmptyState title={error}><Button variant="outlined" onClick={() => setAttempt(attempt + 1)}>Try again</Button></EmptyState>
      ) : !posts ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          {[1, 2, 3].map((n) => <Skeleton key={n} variant="rounded" height={180} />)}
        </Box>
      ) : posts.length === 0 && !cursor ? (
        <EmptyState title="No posts yet" text="Write the first one above." />
      ) : (
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)" }}>
          {posts.map((p) => <Post key={p._id} post={p} userId={user._id} onChange={change} onDelete={setDoomed} />)}
        </Box>
      )}

      {cursor && (
        <Box sx={{ textAlign: "center", mt: 3 }}>
          <Button variant="outlined" onClick={loadOlder} disabled={loadingOlder}>{loadingOlder ? "Loading" : "Load older posts"}</Button>
        </Box>
      )}

      <Dialog open={Boolean(doomed)} onClose={() => !deleting && setDoomed(null)}>
        <DialogTitle>Delete this post?</DialogTitle>
        <DialogContent><Typography color="text.secondary">Its likes and comments go with it. This cannot be undone.</Typography></DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDoomed(null)} disabled={deleting} sx={{ color: "text.secondary" }}>Keep it</Button>
          <Button color="error" variant="outlined" onClick={remove} disabled={deleting}>Delete post</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Feeds;
