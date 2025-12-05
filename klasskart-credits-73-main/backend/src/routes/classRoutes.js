const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

// 1. /classes
// GET /classes → return all classes including instructor info
router.get("/classes", async (req, res) => {
  try {
    const classes = await prisma.class.findMany({
      include: { instructor: true },
    });
    res.json(classes);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch classes", details: err.message });
  }
});

// GET /classes/:id → return single class with instructor and reviews (public route, no auth required)
router.get("/classes/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const classItem = await prisma.class.findUnique({
      where: { id },
      include: { instructor: true, reviews: true }
    });
    if (!classItem) return res.status(404).json({ error: "Class not found" });
    // Ensure learningOutcomes and requirements are always arrays
    classItem.learningOutcomes = Array.isArray(classItem.learningOutcomes) ? classItem.learningOutcomes : [];
    classItem.requirements = Array.isArray(classItem.requirements) ? classItem.requirements : [];
    res.json(classItem);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch class", details: err.message });
  }
});

// 2. /bookings
// POST /classes/:id/book → create a booking for a class using authenticated user
const requireAuth = require("../middleware/auth");
router.post("/classes/:id/book", requireAuth, async (req, res) => {
  const { id } = req.params;
  const userId = req.user?.userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  try {
    // Fetch user and class
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const classItem = await prisma.class.findUnique({ where: { id } });
    if (!user || !classItem) return res.status(404).json({ error: "User or class not found" });
    if (user.credits < classItem.credits) {
      return res.status(400).json({ error: "Not enough credits to book this class" });
    }
    if (classItem.spots <= 0) return res.status(400).json({ error: "No spots available" });
    // Deduct credits, decrement spots and create booking in a transaction
    const [updatedUser, updatedClass, booking] = await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { credits: { decrement: classItem.credits } },
      }),
      prisma.class.update({
        where: { id },
        data: { spots: { decrement: 1 } },
      }),
      prisma.booking.create({
        data: {
          classId: id,
          userId,
        },
      })
    ]);
    res.status(201).json({ message: "Booking created", booking, creditsLeft: updatedUser.credits, spotsLeft: updatedClass.spots });
  } catch (err) {
    res.status(500).json({ error: "Failed to create booking", details: err.message });
  }
});

// GET /users/:id/bookings → get all bookings for a user with class info
router.get("/users/:id/bookings", async (req, res) => {
  const { id } = req.params;
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: id },
      include: { class: true },
      orderBy: { createdAt: 'desc' }
    });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch bookings", details: err.message });
  }
});

// POST /bookings/:id/cancel -> cancel a booking (auth required)
router.post('/bookings/:id/cancel', requireAuth, async (req, res) => {
  const { id } = req.params; // booking id
  const userId = req.user?.userId;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const booking = await prisma.booking.findUnique({ where: { id }, include: { class: true } });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.userId !== userId) return res.status(403).json({ error: 'Not allowed to cancel this booking' });
    if (booking.status === 'cancelled') return res.status(400).json({ error: 'Booking already cancelled' });

    // Mark booking cancelled and increment class spots inside a transaction. No credit refund.
    const [updatedBooking, updatedClass] = await prisma.$transaction([
      prisma.booking.update({ where: { id }, data: { status: 'cancelled' } }),
      prisma.class.update({ where: { id: booking.classId }, data: { spots: { increment: 1 } } }),
    ]);

    res.json({ message: 'Booking cancelled (no refund)', booking: updatedBooking, spotsLeft: updatedClass.spots });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel booking', details: err.message });
  }
});

// 3. /reviews
// POST /classes/:id/review → create a review for a class with rating, comment, userName from request body
router.post("/classes/:id/review", async (req, res) => {
  const { id } = req.params;
  const { rating, comment, userName } = req.body;
  if (!rating || !userName) return res.status(400).json({ error: "rating and userName are required" });
  try {
    const review = await prisma.review.create({
      data: {
        classId: id,
        rating,
        comment,
        userName,
      },
    });
    res.status(201).json({ message: "Review created", review });
  } catch (err) {
    res.status(500).json({ error: "Failed to create review", details: err.message });
  }
});

// GET /classes/:id/reviews → get all reviews for a class
router.get("/classes/:id/reviews", async (req, res) => {
  const { id } = req.params;
  try {
    const reviews = await prisma.review.findMany({
      where: { classId: id },
    });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch reviews", details: err.message });
  }
});

module.exports = router;
