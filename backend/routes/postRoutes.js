import express from 'express';
import { upload } from "../middleware/uploadMiddleware.js";
import { createPost, getPostsByUser, getAllPosts, deletePost, toggleLikePost, addCommentToPost } from '../controller/postController.js';
import authMiddleware from "../middleware/authMiddleware.js";
import { validateId } from "../middleware/validateId.js";

const postRouter = express.Router();

postRouter.param('id', validateId);
postRouter.param('userId', validateId);
postRouter.use(authMiddleware);

postRouter.post('/', upload.single('image'), createPost);
postRouter.get('/', getAllPosts);
postRouter.get('/user/:userId', getPostsByUser);
postRouter.delete('/:id', deletePost);
postRouter.post('/:id/like', toggleLikePost);
postRouter.post("/:id/comment", addCommentToPost);

export default postRouter;
