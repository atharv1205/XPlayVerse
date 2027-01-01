import mongoose from "mongoose";
import Post from "../models/Post.js";
import Squad from "../models/Squad.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";
import { PUBLIC_FIELDS } from "../utils/publicUser.js";
import { shapeSquads } from "../utils/squadShape.js";

const PAGE_SIZE = 20;

// Loads posts with their people, and turns linked squads into the same shape as /api/squads.
const loadPosts = async (query, viewer) => {
  const posts = await query
    .populate("userId", PUBLIC_FIELDS)
    .populate("comments.userId", PUBLIC_FIELDS)
    .populate("squad")
    .lean();

  const squads = await shapeSquads(posts.map((post) => post.squad).filter(Boolean), viewer);
  const byId = new Map(squads.map((squad) => [String(squad._id), squad]));
  return posts.map((post) => ({ ...post, squad: byId.get(String(post.squad?._id)) ?? null }));
};

const sendPost = async (req, res, id, status = 200) => {
  const [post] = await loadPosts(Post.find({ _id: id }), req.user);
  if (!post) return res.status(404).json({ message: "Post not found" });
  res.status(status).json(post);
};

export const createPost = async (req, res, next) => {
  try {
    const { caption = "", squadId } = req.body;
    if (typeof caption !== "string" || caption.length > 2000) {
      return res.status(400).json({ message: "Caption can have at most 2000 characters" });
    }
    if (!caption.trim() && !req.file && !squadId) {
      return res.status(400).json({ message: "Write something or add an image" });
    }
    if (squadId) {
      if (!mongoose.isObjectIdOrHexString(squadId)) return res.status(400).json({ message: "Invalid id" });
      if (!(await Squad.exists({ _id: squadId }))) return res.status(404).json({ message: "Squad not found" });
    }

    const image = await uploadImage(req.file);
    const post = await Post.create({
      userId: req.user._id,
      caption: caption.trim(),
      image,
      squad: squadId || undefined,
    });
    await sendPost(req, res, post._id, 201);
  } catch (err) {
    next(err);
  }
};

export const getAllPosts = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.before) {
      const before = new Date(String(req.query.before));
      if (Number.isNaN(before.getTime())) return res.status(400).json({ message: "Invalid date" });
      filter.createdAt = { $lt: before };
    }

    res.json(await loadPosts(Post.find(filter).sort({ createdAt: -1 }).limit(PAGE_SIZE), req.user));
  } catch (err) {
    next(err);
  }
};

export const getPostsByUser = async (req, res, next) => {
  try {
    res.json(await loadPosts(Post.find({ userId: req.params.userId }).sort({ createdAt: -1 }), req.user));
  } catch (err) {
    next(err);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }
    if (!post.userId.equals(req.user._id)) {
      return res.status(403).json({ message: "You can only delete your own posts" });
    }
    await post.deleteOne();
    res.status(200).json({ message: "Post deleted successfully" });
  } catch (err) {
    next(err);
  }
};

export const toggleLikePost = async (req, res, next) => {
  try {
    const me = req.user._id;
    const unliked = await Post.updateOne({ _id: req.params.id, likes: me }, { $pull: { likes: me } });
    if (!unliked.matchedCount) await Post.updateOne({ _id: req.params.id }, { $addToSet: { likes: me } });
    await sendPost(req, res, req.params.id);
  } catch (err) {
    next(err);
  }
};

export const addCommentToPost = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }
    if (text.length > 1000) {
      return res.status(400).json({ message: "Comment can have at most 1000 characters" });
    }

    await Post.updateOne(
      { _id: req.params.id },
      { $push: { comments: { userId: req.user._id, text: text.trim() } } }
    );
    await sendPost(req, res, req.params.id);
  } catch (err) {
    next(err);
  }
};
