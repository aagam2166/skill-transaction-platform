import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { findUserById } from "../models/user.model.js";

export const verifyJWT = asyncHandler(async (req, res, next) => { // Fixed 'resizeBy' to 'res'
    const authHeader = req.header("Authorization");
    const headerToken = authHeader?.replace(/^Bearer\s+/i, "").trim();
    const token = req.cookies?.accessToken || headerToken;

    if (!token) {
        throw new ApiError(401, "Access token is missing");
    }

    let decodedToken;

    try {
        decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (error) { // Catch blocks generally need an error binding or just 'catch' in newer JS
        throw new ApiError(401, "Invalid or expired access token");
    }

    // Usually, JWT payloads use '_id' or 'id' based on your DB schema. 
    // Ensure this matches what you set in your sign() function.
    const user = await findUserById(decodedToken?.id || decodedToken?._id);

    if (!user) {
        throw new ApiError(401, "Invalid access token");
    }

    req.user = {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        bio: user.bio,
        profile_pic: user.profile_pic
    };

    next();
});