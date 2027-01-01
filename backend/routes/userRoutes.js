import express from "express";
import { upload } from "../middleware/uploadMiddleware.js";
import { GET, GETBYID, LOGIN, DELETE, UPDATE, LOGOUT, SEND_SIGNUP_OTP, VERIFY_SIGNUP_OTP } from "../controller/userController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { loginLimiter, signupLimiter, verifyLimiter } from "../middleware/rateLimiters.js";
import { validateId } from "../middleware/validateId.js";

const userRouter = express.Router();

userRouter.param('id', validateId);

userRouter.get('/', authMiddleware, GET);
userRouter.get('/:id', authMiddleware, GETBYID);
userRouter.post('/signup', signupLimiter, upload.single('profilePicture'), SEND_SIGNUP_OTP);
userRouter.post("/signup/verify-otp", verifyLimiter, VERIFY_SIGNUP_OTP);
userRouter.post('/login', loginLimiter, LOGIN);
userRouter.put('/:id', authMiddleware, UPDATE);
userRouter.delete('/:id', authMiddleware, DELETE);
userRouter.post('/logout', LOGOUT);

export default userRouter;
