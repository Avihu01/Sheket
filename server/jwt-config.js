const jwt = require("jsonwebtoken");

const SECRET = process.env.JWT_SECRET || "your-super-secret-key-change-this-in-production";

const generateToken = function (userId, username) {
  return jwt.sign(
    { id: userId, username: username },
    SECRET,
    { expiresIn: "7d" }
  );
};

const verifyToken = function (token) {
  try {
    const decoded = jwt.verify(token, SECRET);
    return decoded;
  } catch (err) {
    return null;
  }
};

const authMiddleware = function (req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  req.user = decoded;
  next();
};

module.exports = { generateToken, verifyToken, authMiddleware };