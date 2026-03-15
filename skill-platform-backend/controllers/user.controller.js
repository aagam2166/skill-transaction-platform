import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { generateAccessAndRefreshTokens } from "../utils/tokens.js";
import { findUserById, updateUserPassword, updateUserRefreshToken, updateUserDetails, updateUserAvatar as updateUserAvatarDb } from "../models/user.model.js";
import bcrypt from "bcryptjs";
import { findUserByEmailOrUsername, createUser } from "../models/user.model.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";

export const registerUser = asyncHandler(async (req, res) => {
  const { username, full_name, email, password, bio } = req.body;

  if (!username || !full_name || !email || !password) {
    throw new ApiError(400, "All required fields must be provided");
  }

  const existingUser = await findUserByEmailOrUsername(email, username);

  if (existingUser) {
    throw new ApiError(409, "User with this email or username already exists");
  }

  const userBio = bio || "";

  const hashedPassword = await bcrypt.hash(password, 10);

  const profilePicPath = req.file?.path;

  let profile_pic = "";

  if (profilePicPath) {
    const uploaded = await uploadToCloudinary(profilePicPath, {
      folder: "users/profile_pics"
    });

    if (!uploaded || !uploaded.secure_url) {
      throw new ApiError(500, "Profile picture upload failed");
    }

    profile_pic = uploaded.secure_url;
  }

  const userId = await createUser({
    username,
    full_name,
    email,
    password: hashedPassword,
    bio: userBio,
    profile_pic
  });

  return res
    .status(201)
    .json(new ApiResponse(201, { userId }, "User created successfully"));
});

export const loginUser = asyncHandler(async (req, res) => {
  const { email, username, password } = req.body;

  // Check if already logged in
  const existingToken = req.cookies?.accessToken;
  if (existingToken) {
    try {
      jwt.verify(existingToken, process.env.ACCESS_TOKEN_SECRET);
      // Token is valid - user already logged in
      throw new ApiError(400, "Already logged in. Please logout first.");
    } catch (err) {
      // Only catch JWT errors, not ApiError
      if (err.statusCode) {
        throw err; // Throw ApiError
      }
      // Token invalid/expired, proceed with login
    }
  }

  if (!email && !username) {
    throw new ApiError(400, "Username or email is required");
  }

  if (!password) {
    throw new ApiError(400, "Password is required");
  }

  const user = await findUserByEmailOrUsername(email, username);

  if (!user) {
    throw new ApiError(404, "User does not exist");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid credentials");
  }

  const { accessToken, refreshToken } = generateAccessAndRefreshTokens(user);

  await updateUserRefreshToken(user.id, refreshToken);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict"
  };

  const safeUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    full_name: user.full_name
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        { user: safeUser },
        "User logged in successfully"
      )
    );
});

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.cookies?.refreshToken || req.body?.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "Unauthorized request");
  }

  let decodedToken;

  try {
    decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );
  } catch {
    throw new ApiError(401, "Invalid refresh token");
  }

  const user = await findUserById(decodedToken.id);

  if (!user) {
    throw new ApiError(401, "Invalid refresh token");
  }

  if (incomingRefreshToken !== user.refresh_token) {
    throw new ApiError(401, "Refresh token expired or reused");
  }

  const { accessToken, refreshToken } = generateAccessAndRefreshTokens(user);

  await updateUserRefreshToken(user.id, refreshToken);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict"
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        { accessToken },
        "Access token refreshed successfully"
      )
    );
});

export const getCurrentUser = asyncHandler(async(req,res)=>{
  return res.status(200).json(
    new ApiResponse(200,req.user,"User fetched successfully")
  );
  //No error handling is done since if someone reaches here it is guaranteed that he is a valid user
})

export const logOut = asyncHandler(async(req,res)=>{
  //we have to clear refresh token from the database
  await updateUserRefreshToken(req.user.id,null);

  //Cookie options 

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict"
  };

  return res
    .status(200)
    .clearCookie("accessToken",cookieOptions)
    .clearCookie("refreshToken",cookieOptions)
    .json(new ApiResponse(200,{},"User logged out successfully"));

});

export const changeCurrentPassword = asyncHandler(async(req,res)=>{
  const {oldPassword, newPassword} = req.body;

  if(!oldPassword || !newPassword){
    throw new ApiError(400,"Old and new passwords are required");
  }

  if(oldPassword === newPassword){
    throw new ApiError(400,"New password cannot be same as old password");
  }

  const user = await findUserById(req.user.id);

  const isPasswordCorrect = await bcrypt.compare(oldPassword,user.password);

  if(!isPasswordCorrect){
    throw new ApiError(401,"Invalid old password");
  }

  const hashedPassword = await bcrypt.hash(newPassword,10);
  await updateUserPassword(req.user.id, hashedPassword);

  return res
  .status(200)
  .json(new ApiResponse(200,{},"Password changed successfully"));
});

export const updateAccountDetails = asyncHandler(async(req,res)=>{
  const {full_name,bio} = req.body;

  if(!full_name && !bio){
    throw new ApiError(400,"At least one field is required to update");
  }

  const user = await findUserById(req.user.id);

  const updatedFullName = full_name || user.full_name;
  const updatedBio = bio || user.bio;

  await updateUserDetails(req.user.id, updatedFullName, updatedBio);

  const updatedUser = await findUserById(req.user.id);

  return res
    .status(200)
    .json(new ApiResponse(200,updatedUser,"Account details updated successfully"));
});

export const getUserById = asyncHandler(async(req,res)=>{
  const {userId} = req.params;

  if(!userId){
    throw new ApiError(400,"User ID is required");
  }

  const user = await findUserById(userId);

  if(!user){
    throw new ApiError(404,"User not found");
  }

  const safeUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    full_name: user.full_name,
    bio: user.bio,
    profile_pic: user.profile_pic
  };

  return res
  .status(200)
  .json(new ApiResponse(200,safeUser, "User fetched successfully"));


});

export const updateUserAvatar = asyncHandler(async(req,res)=>{
  const profilePicPath = req.file?.path;

  if(!profilePicPath){
    throw new ApiError(400,"Profile picture is required");
  }

  const uploaded = await uploadToCloudinary(profilePicPath,{
    folder: "users/avatars"
  });

  if(!uploaded || !uploaded.secure_url){
    throw new ApiError(500,"Avatar upload failed");
  }

  await updateUserAvatarDb(req.user.id, uploaded.secure_url);

  const updatedUser = await findUserById(req.user.id);

  return res
  .status(200)
  .json(new ApiResponse(200,updatedUser,"Avatar updated successfully"));
})