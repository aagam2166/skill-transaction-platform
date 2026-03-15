import pool from "../config/db.js";

export const createUser = async ({
  username,
  full_name,
  email,
  password,
  bio = "",
  profile_pic = ""
}) => {
  const [result] = await pool.query(
    `INSERT INTO users (username, full_name, email, password, bio, profile_pic)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [username, full_name, email, password, bio, profile_pic]
  );

  return result.insertId;
};


export const findUserByEmailOrUsername = async (email, username) => {
  const [rows] = await pool.query(
    `SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1`,
    [email, username]
  );

  return rows[0];
};

export const updateUserRefreshToken = async (userId,refreshToken) => {
  await pool.query(
    `UPDATE users set refresh_token = ? WHERE id = ?`,
    [refreshToken,userId]
  );
};

export const findUserById = async (userId) => {
  const [rows] = await pool.query(
    `SELECT * FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );

  return rows[0];
}

export const updateUserPassword = async (userId, hashedPassword) => {
  await pool.query(
    `UPDATE users SET password = ? WHERE id = ?`,
    [hashedPassword,userId]
  );
};


export const updateUserDetails = async (userId, full_name, bio) => {
  await pool.query(
    `UPDATE users SET full_name = ?, bio = ? WHERE id = ?`,
    [full_name,bio,userId]
  );
};

export const updateUserAvatar = async (userId, profilePic) => {
  await pool.query(
    `UPDATE users SET profile_pic = ? WHERE id = ?`,
    [profilePic,userId]
  );
};

