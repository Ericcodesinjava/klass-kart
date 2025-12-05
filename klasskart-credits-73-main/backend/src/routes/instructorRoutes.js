const router = require("express").Router();
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Extract userId from Authorization header (JWT). Returns null if missing/invalid.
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

// Helper: find instructor for a user, prefer lookup by userId then fallback to name
async function findInstructorForUser(uid, name) {
  try {
    const byId = await prisma.instructor.findFirst({ where: { userId: uid } });
    if (byId) return byId;
  } catch (err) {
    // fallthrough to name lookup
  }
  try {
    return await prisma.instructor.findFirst({ where: { name: name || '' } });
  } catch (err) {
    return null;
  }
}

// POST /resign → allow an instructor to voluntarily resign
// Safety: do NOT delete records. Attempt to mark instructor/classes inactive if those columns exist.
router.post('/resign', async (req, res) => {
  try {
    const uid = userIdFromRequest(req);
    if (!uid) return res.status(401).json({ error: 'Authentication required' });

    const user = await prisma.user.findUnique({ where: { id: uid } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role !== 'INSTRUCTOR') return res.status(400).json({ error: 'User is not an instructor' });

    // Find instructor profile (best-effort). If not found, we still downgrade user role.
    const instructor = await findInstructorForUser(uid, user.name || user.email);

    // Try to perform all updates in a single transaction. If schema doesn't include
    // isActive fields, the transaction may fail — in that case we fallback to a
    // safe non-transactional approach so the user's role is still revoked.
    const ops = [];
    ops.push(prisma.user.update({ where: { id: uid }, data: { role: 'USER' } }));

    if (instructor) {
      // Best-effort: include instructor.isActive and class.isActive updates only
      // if those fields exist. We'll attempt them and let the transaction fail
      // if the fields are missing; fallback below will handle that case.
      ops.push(prisma.instructor.update({ where: { id: instructor.id }, data: { isActive: false } }));
      ops.push(prisma.class.updateMany({ where: { instructorId: instructor.id }, data: { isActive: false } }));
    }

    try {
      await prisma.$transaction(ops);
      return res.json({ ok: true });
    } catch (txErr) {
      // Transaction failed (likely missing columns). Fallback: perform minimal
      // user role downgrade, then try instructor/class updates individually.
      try {
        await prisma.user.update({ where: { id: uid }, data: { role: 'USER' } });
      } catch (uErr) {
        // This should be very rare; if it fails return error
        return res.status(500).json({ error: 'Failed to revoke instructor role', details: String(uErr.message || uErr) });
      }

      if (instructor) {
        try {
          await prisma.instructor.update({ where: { id: instructor.id }, data: { isActive: false } });
        } catch (iErr) {
          // ignore: schema may not have isActive
          console.warn('instructor.isActive update skipped:', iErr.message || iErr);
        }
        try {
          await prisma.class.updateMany({ where: { instructorId: instructor.id }, data: { isActive: false } });
        } catch (cErr) {
          // ignore: schema may not have isActive
          console.warn('class.isActive update skipped:', cErr.message || cErr);
        }
      }

      return res.json({ ok: true });
    }
  } catch (err) {
    console.error('Resign failed', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'Failed to process resign', details: String(err.message || err) });
  }
});

// GET /classes/:classId/students → get students enrolled in a class
// Safety: read-only operation. Verify instructor owns the class.
router.get('/classes/:classId/students', async (req, res) => {
  try {
    const uid = userIdFromRequest(req);
    if (!uid) return res.status(401).json({ error: 'Authentication required' });

    const { classId } = req.params;
    if (!classId) return res.status(400).json({ error: 'classId required' });

    // Verify the class exists and instructor owns it
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (!cls) return res.status(404).json({ error: 'Class not found' });

    // Find instructor associated with the current user (same logic as /classes in teacherRoutes)
    const user = await prisma.user.findUnique({ where: { id: uid } });
    let instructor = await prisma.instructor.findFirst({ where: { userId: uid } });
    if (!instructor) {
      instructor = await prisma.instructor.findFirst({ where: { name: user?.name || user?.email || '' } });
    }

    // Temporary debug logs for verification (remove after confirming behavior)
    console.log('view-students route: req.user.id =', req.user ? req.user.id : undefined);
    console.log('view-students route: uid =', uid);
    console.log('view-students route: instructor.id =', instructor ? instructor.id : null);
    console.log('view-students route: class.instructorId =', cls.instructorId);

    if (!instructor || cls.instructorId !== instructor.id) {
      return res.status(403).json({ error: 'Not authorized to view this class' });
    }

    // Fetch all bookings for this class with user details
    const bookings = await prisma.booking.findMany({
      where: { classId: classId },
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    // Transform to student list with bookedAt
    const students = bookings.map(b => ({
      id: b.user.id,
      name: b.user.name,
      email: b.user.email,
      bookedAt: b.createdAt
    }));

    return res.json({ students });
  } catch (err) {
    console.error('Get students failed', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'Failed to fetch students', details: String(err.message || err) });
  }
});

module.exports = router;
