
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Helper: try to extract userId from Authorization header JWT if present
function userIdFromRequest(req) {
	try {
		const auth = req.headers.authorization;
		if (!auth || !auth.startsWith('Bearer ')) return null;
		const token = auth.split(' ')[1];
		const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
		return decoded.userId;
	} catch (err) {
		return null;
	}
}

// GET /interests/:userId → get user interests
router.get("/interests/:userId", async (req, res) => {
	const paramId = req.params.userId;
	const userId = userIdFromRequest(req) || paramId;
	if (!userId) return res.status(400).json({ error: 'userId required' });
	try {
		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) return res.status(404).json({ error: "User not found" });
		res.json({ interests: user.interests || [] });
	} catch (err) {
		res.status(500).json({ error: "Failed to fetch interests", details: err.message });
	}
});

// POST /interests/:userId → update user interests
router.post("/interests/:userId", async (req, res) => {
	const paramId = req.params.userId;
	const userId = userIdFromRequest(req) || paramId;
	const { interests } = req.body; // interests should be an array of strings
	if (!Array.isArray(interests)) return res.status(400).json({ error: "Interests must be an array" });

	// Allow updating interests immediately after signup when frontend provides userId param.
	// If no userId can be resolved, reject.
	if (!userId) return res.status(400).json({ error: 'userId required to update interests' });

	try {
		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) return res.status(404).json({ error: "User not found" });
		const updated = await prisma.user.update({ where: { id: userId }, data: { interests } });
		res.json({ interests: updated.interests });
	} catch (err) {
		res.status(500).json({ error: "Failed to update interests", details: err.message });
	}
});

// GET /credits/:userId → get user credits
router.get("/credits/:userId", async (req, res) => {
	const paramId = req.params.userId;
	const userId = userIdFromRequest(req) || paramId;
	if (!userId) return res.status(400).json({ error: 'userId required' });
	try {
		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) return res.status(404).json({ error: "User not found" });
		res.json({ credits: user.credits });
	} catch (err) {
		res.status(500).json({ error: "Failed to fetch credits", details: err.message });
	}
});

// POST /credits/:userId → update user credits (add or deduct)
router.post("/credits/:userId", async (req, res) => {
	const paramId = req.params.userId;
	const userId = userIdFromRequest(req) || paramId;
	const { amount } = req.body; // amount can be positive (add) or negative (deduct)
	if (typeof amount !== "number") return res.status(400).json({ error: "Amount must be a number" });
	// require authentication for credit updates
	if (!userIdFromRequest(req)) return res.status(401).json({ error: 'Authentication required to update credits' });
	try {
		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) return res.status(404).json({ error: "User not found" });
		const newCredits = user.credits + amount;
		if (newCredits < 0) return res.status(400).json({ error: "Insufficient credits" });
		const updated = await prisma.user.update({ where: { id: userId }, data: { credits: newCredits } });
		res.json({ credits: updated.credits });
	} catch (err) {
		res.status(500).json({ error: "Failed to update credits", details: err.message });
	}
});

// POST /register → create a new user
router.post("/register", async (req, res) => {
	const { email, password, name, city, country } = req.body;
	if (!email || !password || !name) {
		return res.status(400).json({ error: "All fields are required" });
	}
	try {
		const existingUser = await prisma.user.findUnique({ where: { email } });
		if (existingUser) {
			return res.status(409).json({ error: "User already exists" });
		}
		const hashedPassword = await bcrypt.hash(password, 10);
		// Build create data, include city/country only when provided to keep behavior explicit
		const createData = { email, password: hashedPassword, name };
		if (typeof city === 'string' && city.trim() !== '') createData.city = city.trim();
		if (typeof country === 'string' && country.trim() !== '') createData.country = country.trim();

		const user = await prisma.user.create({ data: createData });
		res.status(201).json({ message: "User registered successfully", user: { id: user.id, email: user.email, name: user.name, city: user.city || null, country: user.country || null } });
	} catch (err) {
		res.status(500).json({ error: "Registration failed", details: err.message });
	}
});

// POST /login → login an existing user
router.post("/login", async (req, res) => {
	const { email, password } = req.body;
	if (!email || !password) {
		return res.status(400).json({ error: "Email and password are required" });
	}
	try {
		const user = await prisma.user.findUnique({ where: { email } });
		if (!user) {
			return res.status(401).json({ error: "Invalid credentials" });
		}
		const isMatch = await bcrypt.compare(password, user.password);
		if (!isMatch) {
			return res.status(401).json({ error: "Invalid credentials" });
		}
		const token = jwt.sign({ userId: user.id, email: user.email }, process.env.JWT_SECRET || "secret", { expiresIn: "1d" });
		res.json({ message: "Login successful", token, user: { id: user.id, email: user.email, name: user.name, role: user.role, city: user.city || null, country: user.country || null } });
	} catch (err) {
		res.status(500).json({ error: "Login failed", details: err.message });
	}
});

module.exports = router;
