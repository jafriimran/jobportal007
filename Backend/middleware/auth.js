import jwt from "jsonwebtoken";
 
export function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
 
    if (!token) {
      return res.status(401).json({ message: "Login required" });
    }
 
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
 
export function requireEmployer(req, res, next) {
  if (req.user?.role !== "employer") {
    return res.status(403).json({ message: "Employers only" });
  }
  next();
}

export function requireJobSeeker(req, res, next) {
  if (req.user?.role !== "jobseeker") {
    return res.status(403).json({ message: "Job seekers only" });
  }
  next();
}