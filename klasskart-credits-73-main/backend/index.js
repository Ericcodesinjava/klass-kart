const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const app = express();

// Allow CORS including Authorization header to satisfy browser preflight requests
app.use(
  cors({
    origin: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  })
);

app.use(express.json());
// Parse urlencoded bodies (PayU form posts may send urlencoded data)
app.use(express.urlencoded({ extended: true }));

// ---------------- ROUTES ---------------- //

// Auth routes
const authRoutes = require("./src/routes/authRoutes");
app.use("/api/auth", authRoutes);

// Class, booking, and review routes
const classRoutes = require("./src/routes/classRoutes");
app.use("/api", classRoutes);

// Teacher application routes (application + admin approval)
const teacherRoutes = require("./src/routes/teacherRoutes");
app.use("/api/teachers", teacherRoutes);

// Instructor-specific actions (resign) mounted at /api/instructor
const instructorRoutes = require("./src/routes/instructorRoutes");
app.use("/api/instructor", instructorRoutes);

// Payment routes (PayU sandbox)
const paymentRoutes = require("./src/routes/paymentRoutes");
app.use("/api/payments", paymentRoutes);

// ✅ Chatbot routes (NEW — safe, isolated)
const chatbotRoutes = require("./src/routes/chatbotRoutes");
app.use("/", chatbotRoutes);

// ---------------- TEST ROUTE ---------------- //

app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

// ---------------- SERVER ---------------- //

// Use .env PORT or fallback to 4000
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
