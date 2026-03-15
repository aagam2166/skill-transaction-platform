import express from "express";
import {
  registerUser,
  loginUser,
  refreshAccessToken,
  getCurrentUser,
  changeCurrentPassword,
  logOut,
  updateAccountDetails,
  getUserById,
  updateUserAvatar
} from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

/* -------------------- public routes -------------------- */
router.post("/register", upload.single("profile_pic"), registerUser);
router.post("/login", loginUser);
router.post("/refresh-token", refreshAccessToken);

/* -------------------- protected routes -------------------- */
router.get("/me", verifyJWT, getCurrentUser);
router.post("/change-password", verifyJWT, changeCurrentPassword);
router.post("/logout", verifyJWT, logOut);
router.patch("/update-details", verifyJWT, updateAccountDetails);
router.patch("/avatar", verifyJWT, upload.single("profile_pic"), updateUserAvatar);

/* -------------------- dynamic routes -------------------- */
router.get("/:userId", getUserById);

export default router;

