const router = require("express").Router();
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Helper: find instructor for a user, prefer userId lookup but fall back to name-based lookup
async function findInstructorForUser(uid, name) {
  try {
    // try userId lookup (may throw if column doesn't exist yet)
    const byId = await prisma.instructor.findFirst({ where: { userId: uid } });
    if (byId) return byId;
  } catch (err) {
    console.warn('findInstructorForUser: userId lookup failed, falling back to name lookup', err.message || err);
  }
  try {
    return await prisma.instructor.findFirst({ where: { name: name || '' } });
  } catch (err) {
    console.error('findInstructorForUser: name lookup also failed', err.message || err);
    return null;
  }
}

// Helper: create instructor and try to set userId if possible; fall back if DB doesn't support userId
async function createInstructorForUser(uid, name) {
  try {
    return await prisma.instructor.create({ data: { name: name || uid, userId: uid, title: 'Instructor', bio: '', avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name || uid}`, experience: '0+ years', rating: 4.5, students: '0' } });
  } catch (err) {
    console.warn('createInstructorForUser: create with userId failed, retrying without userId', err.message || err);
    try {
      return await prisma.instructor.create({ data: { name: name || uid, title: 'Instructor', bio: '', avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name || uid}`, experience: '0+ years', rating: 4.5, students: '0' } });
    } catch (err2) {
      console.error('createInstructorForUser: failed to create instructor', err2.message || err2);
      throw err2;
    }
  }
}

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

async function requireAdmin(req, res, next) {
  const uid = userIdFromRequest(req);
  if (!uid) return res.status(401).json({ error: 'Authentication required' });
  const user = await prisma.user.findUnique({ where: { id: uid } });
  if (!user || user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  req.user = user;
  next();
}

// POST /apply → submit application
router.post("/apply", async (req, res) => {
  // Prefer JWT, but allow post-signup flow by accepting a userId in the request body
  let uid = userIdFromRequest(req);
  if (!uid && req.body && req.body.userId) uid = req.body.userId;
  if (!uid) return res.status(401).json({ error: 'Authentication required to apply (send JWT or userId in body)' });
    const { bio, experience, samples, title, description, category, credits, duration, date, startTime, durationMinutes, mode, meetingLinkOrLocation, location, spots } = req.body;
  if (!bio) return res.status(400).json({ error: 'bio is required' });
  try {
    // don't allow users who are already instructors to re-apply
    const user = await prisma.user.findUnique({ where: { id: uid } });
    if (user && user.role === 'INSTRUCTOR') return res.status(400).json({ error: 'You are already an instructor' });

    const existing = await prisma.instructorApplication.findFirst({ where: { userId: uid, status: 'PENDING' } });
    if (existing) return res.status(400).json({ error: 'You already have a pending application' });
    // explicitly create the application with PENDING status (Prisma schema defaults to PENDING too)
    const app = await prisma.instructorApplication.create({ data: { userId: uid, bio: bio || '', experience: experience || '', samples: samples || [], status: 'PENDING' } });
    res.status(201).json({ ok: true, application: app, message: 'Application submitted. Status: PENDING' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit application', details: err.message });
  }
});

// GET /applications → list all applications (demo: relaxed admin-only restriction)
// NOTE: This route intentionally relaxes the admin check for demo/demo UX — re-enable requireAdmin for production.
router.get("/applications", async (req, res) => {
  try {
    // Return all applications with associated user info (name, email) ordered by newest first
    const apps = await prisma.instructorApplication.findMany({
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ applications: apps });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list applications', details: err.message });
  }
});

// GET /application → return the current user's application (JWT preferred, falls back to ?userId=)
router.get('/application', async (req, res) => {
  try {
    let uid = userIdFromRequest(req);
    if (!uid && req.query && req.query.userId) uid = String(req.query.userId);
    if (!uid) return res.status(401).json({ error: 'Authentication required' });

    const app = await prisma.instructorApplication.findFirst({ where: { userId: uid }, orderBy: { createdAt: 'desc' } });
    return res.json({ application: app || null });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch application', details: String(err.message) });
  }
});

// POST /applications/:id/approve → admin approves
router.post("/applications/:id/approve", requireAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    const app = await prisma.instructorApplication.findUnique({ where: { id } });
    if (!app) return res.status(404).json({ error: 'Application not found' });
    if (app.status !== 'PENDING') return res.status(400).json({ error: 'Application not pending' });
    await prisma.instructorApplication.update({ where: { id }, data: { status: 'APPROVED' } });
    // create Instructor profile from user (single record, link to userId)
    const user = await prisma.user.findUnique({ where: { id: app.userId } });
    // Avoid creating duplicates if instructor exists
    const existingInstructor = await prisma.instructor.findFirst({ where: { userId: app.userId } });
    if (!existingInstructor) {
      await prisma.instructor.create({ data: { name: user.name || user.email, userId: app.userId, title: 'Instructor', bio: app.bio || '', avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name || user.email}`, experience: app.experience || '', rating: 4.5, students: '0' } });
    }
    // update user role to INSTRUCTOR
    await prisma.user.update({ where: { id: app.userId }, data: { role: 'INSTRUCTOR' } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to approve', details: err.message });
  }
});

// POST /approve → admin approves by applicationId in body
router.post("/approve", requireAdmin, async (req, res) => {
  const { applicationId } = req.body || {};
  if (!applicationId) return res.status(400).json({ error: 'applicationId is required' });
  try {
    const app = await prisma.instructorApplication.findUnique({ where: { id: applicationId } });
    if (!app) return res.status(404).json({ error: 'Application not found' });
    if (app.status !== 'PENDING') return res.status(400).json({ error: 'Application not pending' });
    await prisma.instructorApplication.update({ where: { id: applicationId }, data: { status: 'APPROVED' } });
    // create Instructor profile from user (single record, link to userId)
    const user = await prisma.user.findUnique({ where: { id: app.userId } });
    const existingInstructor2 = await prisma.instructor.findFirst({ where: { userId: app.userId } });
    if (!existingInstructor2) {
      await prisma.instructor.create({ data: { name: user.name || user.email, userId: app.userId, title: 'Instructor', bio: app.bio || '', avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name || user.email}`, experience: app.experience || '', rating: 4.5, students: '0' } });
    }
    // update user role to INSTRUCTOR
    await prisma.user.update({ where: { id: app.userId }, data: { role: 'INSTRUCTOR' } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to approve', details: err.message });
  }
});

// POST /applications/:id/reject → admin rejects
router.post("/applications/:id/reject", requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { reason } = req.body;
  try {
    const app = await prisma.instructorApplication.findUnique({ where: { id } });
    if (!app) return res.status(404).json({ error: 'Application not found' });
    if (app.status !== 'PENDING') return res.status(400).json({ error: 'Application not pending' });
    await prisma.instructorApplication.update({ where: { id }, data: { status: 'REJECTED' } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reject', details: err.message });
  }
});

// ===== INSTRUCTOR CLASS MANAGEMENT =====

// GET /classes → get current user's classes (requires INSTRUCTOR role)
router.get("/classes", async (req, res) => {
  try {
    const uid = userIdFromRequest(req);
    if (!uid) return res.status(401).json({ error: 'Authentication required' });
    
    const user = await prisma.user.findUnique({ where: { id: uid } });
    if (!user || user.role !== 'INSTRUCTOR') {
      return res.status(403).json({ error: 'Instructor access required' });
    }

    // Find the instructor profile for this user (prefer userId, fallback to name)
    let instructor = await prisma.instructor.findFirst({ where: { userId: uid } });
    if (!instructor) {
      instructor = await prisma.instructor.findFirst({ where: { name: user.name || user.email } });
    }

    if (!instructor) {
      return res.json({ classes: [] });
    }

    // Fetch all classes for this instructor
    const classes = await prisma.class.findMany({
      where: { instructorId: instructor.id },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ classes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch classes', details: err.message });
  }
});

// POST /classes → create a new class (requires INSTRUCTOR role)
router.post("/classes", async (req, res) => {
  try {
    const uid = userIdFromRequest(req);
    if (!uid) return res.status(401).json({ error: 'Authentication required' });

    const user = await prisma.user.findUnique({ where: { id: uid } });
    if (!user || user.role !== 'INSTRUCTOR') {
      return res.status(403).json({ error: 'Instructor access required' });
    }

    // Extract fields from body and validate core required fields
    const { title, description, category, credits, duration, date, startTime, durationMinutes, mode, meetingLinkOrLocation, location, spots, learningOutcomes, requirements } = req.body || {};
    if (!title || !description || !category || credits == null || !duration) {
      return res.status(400).json({ error: 'Missing required fields: title, description, category, credits, duration' });
    }

    // Find or create instructor profile using helpers that handle older schemas
    let instructor = await findInstructorForUser(uid, user.name || user.email);
    if (!instructor) {
      instructor = await createInstructorForUser(uid, user.name || user.email);
    }

    // Create class with only core fields + safe defaults to avoid schema mismatches
    const newClass = await prisma.class.create({
      data: {
        title,
        description,
        category,
        credits: parseInt(credits),
        duration,
        instructorId: instructor.id,
        location: meetingLinkOrLocation || location || 'TBD',
        spots: spots ? parseInt(spots) : 20,
        rating: 4.5,
        image: '',
        learningOutcomes: learningOutcomes || [],
        requirements: requirements || [],
        nextSession: date ? new Date(date) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      }
    });

    return res.status(201).json({ ok: true, class: newClass, message: 'Class created successfully' });
  } catch (err) {
    console.error('Failed to create class', err && err.stack ? err.stack : err);
    // Return helpful error details for debugging (dev). Keep message stable for front-end.
    return res.status(500).json({ error: 'Failed to create class', details: String(err.message || err) });
  }
});

// DELETE /classes/:id → delete a class (instructor-only)
router.delete("/classes/:id", async (req, res) => {
  try {
    const uid = userIdFromRequest(req);
    if (!uid) return res.status(401).json({ error: 'Authentication required' });

    const user = await prisma.user.findUnique({ where: { id: uid } });
    if (!user || user.role !== 'INSTRUCTOR') {
      return res.status(403).json({ error: 'Instructor access required' });
    }

    const classId = req.params.id;
    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: { instructor: true }
    });

    if (!cls) return res.status(404).json({ error: 'Class not found' });

    // Verify the class belongs to the current instructor (prefer userId)
    let instructorProfile = await prisma.instructor.findFirst({ where: { userId: uid } });
    if (!instructorProfile) {
      instructorProfile = await prisma.instructor.findFirst({ where: { name: user.name || user.email } });
    }

    if (!instructorProfile || cls.instructorId !== instructorProfile.id) {
      return res.status(403).json({ error: 'You can only delete your own classes' });
    }

    // Fetch all bookings for this class BEFORE deletion
    const bookings = await prisma.booking.findMany({
      where: { classId }
    });

    // Refund credits to each student (full refund + 10 bonus)
    for (const booking of bookings) {
      const refundAmount = cls.credits + 10;
      console.log(`Refunding userId: ${booking.userId}, credits: ${refundAmount} (base: ${cls.credits} + 10 bonus)`);
      await prisma.user.update({
        where: { id: booking.userId },
        data: { credits: { increment: refundAmount } }
      });
    }

    // Delete all bookings for this class
    await prisma.booking.deleteMany({ where: { classId } });

    // Delete the class
    await prisma.class.delete({ where: { id: classId } });

    res.json({ ok: true, message: 'Class deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete class', details: err.message });
  }
});

// PUT /classes/:id → update a class (instructor-only, must own class)
router.put('/classes/:id', async (req, res) => {
  try {
    const uid = userIdFromRequest(req);
    if (!uid) return res.status(401).json({ error: 'Authentication required' });

    const user = await prisma.user.findUnique({ where: { id: uid } });
    if (!user || user.role !== 'INSTRUCTOR') {
      return res.status(403).json({ error: 'Instructor access required' });
    }

    const classId = req.params.id;
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (!cls) return res.status(404).json({ error: 'Class not found' });

    // Verify ownership via instructor profile
    let instructorProfile = await prisma.instructor.findFirst({ where: { userId: uid } });
    if (!instructorProfile) {
      instructorProfile = await prisma.instructor.findFirst({ where: { name: user.name || user.email } });
    }
    if (!instructorProfile || cls.instructorId !== instructorProfile.id) {
      return res.status(403).json({ error: 'You can only edit your own classes' });
    }

    // Acceptable fields to update
    const { title, description, category, credits, duration, date, startTime, durationMinutes, mode, meetingLinkOrLocation, location, spots, learningOutcomes, requirements } = req.body;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (category !== undefined) updateData.category = category;
    if (credits !== undefined) updateData.credits = parseInt(credits);
    if (duration !== undefined) updateData.duration = duration;
    if (date !== undefined) updateData.date = date ? new Date(date) : null;
    if (startTime !== undefined) updateData.startTime = startTime || null;
    if (durationMinutes !== undefined) updateData.durationMinutes = durationMinutes ? parseInt(durationMinutes) : null;
    if (mode !== undefined) updateData.mode = mode || null;
    if (meetingLinkOrLocation !== undefined) updateData.meetingLinkOrLocation = meetingLinkOrLocation || null;
    if (location !== undefined) updateData.location = location;
    if (spots !== undefined) updateData.spots = parseInt(spots);
    if (Array.isArray(learningOutcomes)) updateData.learningOutcomes = learningOutcomes;
    if (Array.isArray(requirements)) updateData.requirements = requirements;

    const updated = await prisma.class.update({ where: { id: classId }, data: updateData });
    res.json({ ok: true, class: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update class', details: err.message });
  }
});


// DELETE /applications/:id → admin permanently deletes an application
router.delete("/applications/:id", requireAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    // Check if application exists
    const app = await prisma.instructorApplication.findUnique({ where: { id } });
    if (!app) return res.status(404).json({ error: "Application not found" });
    await prisma.instructorApplication.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete application", details: String(err.message) });
  }
});

module.exports = router;

