## Date: 2 March 2026

### 🎯 Goal for Today
Setup backend server and connect MySQL.

### ✅ What I Implemented
- Installed express, mysql2, dotenv
- Created folder structure
- Created db.js with connection pool
- Created app.js and server.js
- Verified MySQL connection
- Configured .env file
- Added nodemon script

### 🧠 Concepts Understood
- Difference between single DB connection and connection pool
- Why environment variables are necessary
- How process.env works
- Why server.js and app.js are separated

### 🐞 Bugs / Problems Faced
- mysql12 typo
- mysql CLI not in PATH
- Missing npm dev script

### 🔍 Root Cause
- Typographical error in require()
- PATH not configured in Windows
- Forgot to define scripts in package.json

### 🛠 Fix Applied
- Corrected to mysql2
- Added MySQL bin folder to PATH
- Added dev script

### 💡 Design Decisions Taken
- Used connection pool instead of single connection
- Server starts only after DB connects
- Separated app and server for scalability


