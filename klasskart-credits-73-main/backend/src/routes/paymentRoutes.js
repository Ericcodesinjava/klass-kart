const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Simple in-memory store for dev checkout sessions
const devSessions = new Map();

// Helper to create PayU hash (simple implementation for test mode)
function generateHash(key, txnid, amount, productinfo, firstname, email, salt) {
  // Sequence as per PayU: key|txnid|amount|productinfo|firstname|email|||||||||||salt
  const hashString = `${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|||||||||||${salt}`;
  return crypto.createHash('sha512').update(hashString).digest('hex');
}

// Initiate payment - returns form fields to post to PayU
router.post('/initiate', async (req, res) => {
  const { userId, amount, packageName } = req.body;
  // Log incoming request for debugging
  console.log('[payments/initiate] incoming:', { headers: req.headers, body: req.body });
  if (!userId || !amount) {
    console.warn('[payments/initiate] missing params', { userId, amount });
    return res.status(400).json({ error: 'userId and amount are required' });
  }

  const PAYU_KEY = process.env.PAYU_MERCHANT_KEY || 'test';
  const PAYU_SALT = process.env.PAYU_MERCHANT_SALT || 'test';
  const PAYU_BASE = process.env.PAYU_BASE_URL || 'https://sandboxsecure.payu.in/_payment';

  const txnid = 'tx_' + Math.random().toString(36).substring(2, 12);
  const productinfo = packageName || 'Credits Purchase';

  // For test mode, generate a hash
  const hash = generateHash(PAYU_KEY, txnid, amount, productinfo, 'User', 'test@example.com', PAYU_SALT);

  return res.json({
    payuUrl: PAYU_BASE,
    key: PAYU_KEY,
    txnid,
    amount,
    productinfo,
    firstname: 'User',
    email: 'test@example.com',
    hash
  });
});

// PayU success callback (simulate webhook). In real integration, PayU will POST to this endpoint.
router.post('/success', async (req, res) => {
  // PayU will send txn details. For now, accept txnid, status, amount, userId
  const { txnid, status, amount, userId, credits, hash } = req.body;
  if (status !== 'success') return res.status(400).json({ error: 'Invalid status' });
  try {
    // If a PayU hash is present, validate it (test mode simple validation)
    const PAYU_KEY = process.env.PAYU_MERCHANT_KEY || 'test';
    const PAYU_SALT = process.env.PAYU_MERCHANT_SALT || 'test';
    if (hash) {
      // Recreate a hash server-side and compare (note: PayU uses a reverse sequence for success responses in real flow)
      const expected = crypto.createHash('sha512').update(`${PAYU_SALT}|${status}|${'|||||||||||'}|${userId || ''}`).digest('hex');
      if (expected !== hash) return res.status(400).json({ error: 'Invalid hash' });
    }

    // Also allow authenticated simulation: require Authorization header with valid JWT
    let simulatedUserId = userId;
    if (!simulatedUserId) {
      const auth = req.headers.authorization;
      if (auth && auth.startsWith('Bearer ')) {
        try {
          const decoded = require('jsonwebtoken').verify(auth.split(' ')[1], process.env.JWT_SECRET || 'secret');
          simulatedUserId = decoded.userId;
        } catch (e) {
          // ignore
        }
      }
    }

    if (simulatedUserId && typeof credits === 'number') {
      const user = await prisma.user.findUnique({ where: { id: simulatedUserId } });
      if (user) {
        const updated = await prisma.user.update({ where: { id: simulatedUserId }, data: { credits: user.credits + credits } });
        return res.json({ message: 'Credits updated', credits: updated.credits });
      }
    }
    return res.json({ message: 'Payment success recorded' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to process success', details: err.message });
  }
});

// PayU failure callback - record or notify
router.post('/failure', (req, res) => {
  // In production, handle failure reasons
  return res.json({ message: 'Payment failed', data: req.body });
});

// Dev-only: simulate adding credits for authenticated user
router.post('/simulate', async (req, res) => {
  try {
    const { credits, userId: bodyUserId } = req.body;
    if (typeof credits !== 'number' || credits <= 0) return res.status(400).json({ error: 'credits number required' });

    let userId = null;
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      try {
        const token = auth.split(' ')[1];
        const decoded = require('jsonwebtoken').verify(token, process.env.JWT_SECRET || 'secret');
        userId = decoded.userId;
      } catch (e) {
        // ignore and fallback
      }
    }

    // Dev convenience: allow passing userId in body when not in production
    if (!userId && bodyUserId && process.env.NODE_ENV !== 'production') {
      userId = bodyUserId;
    }

    if (!userId) return res.status(401).json({ error: 'Auth required or provide userId in body (dev only)' });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const updated = await prisma.user.update({ where: { id: userId }, data: { credits: user.credits + credits } });
    return res.json({ message: 'Credits simulated', credits: updated.credits });
  } catch (err) {
    return res.status(500).json({ error: 'Simulate failed', details: err.message });
  }
});

module.exports = router;

// --- Dev-only redirect checkout simulation ---
// POST /api/payments/dev/session -> create a session and return checkout URL
router.post('/dev/session', (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.status(404).json({ error: 'Not available' });
  const { userId, amount, credits } = req.body;
  if (!userId || !amount || !credits) return res.status(400).json({ error: 'userId, amount and credits required' });
  const sessionId = 'devsess_' + Math.random().toString(36).slice(2, 10);
  devSessions.set(sessionId, { userId, amount, credits, createdAt: Date.now() });
  const url = `/api/payments/dev/checkout/${sessionId}`;
  return res.json({ checkoutUrl: url, sessionId });
});

// GET checkout page (minimal) — click to complete
router.get('/dev/checkout/:sessionId', (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.status(404).send('Not available');
  const { sessionId } = req.params;
  const session = devSessions.get(sessionId);
  if (!session) return res.status(404).send('Session not found');
  // serve a barebones HTML page to simulate checkout
  return res.send(`
    <html><head><title>Dev Checkout</title></head>
    <body style="font-family: Arial; padding:40px;"> 
      <h2>Dev Checkout</h2>
      <p>User: ${session.userId}</p>
      <p>Amount: ${session.amount}</p>
      <p>Credits: ${session.credits}</p>
  <form method="POST" action="/api/payments/dev/complete">
        <input type="hidden" name="sessionId" value="${sessionId}" />
        <button type="submit" style="padding:10px 16px;font-size:16px;">Complete Payment (dev)</button>
      </form>
    </body></html>
  `);
});

// POST complete — mark session done, update user credits and redirect back to app
router.post('/dev/complete', async (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.status(404).json({ error: 'Not available' });
  const { sessionId } = req.body;
  const session = devSessions.get(sessionId);
  if (!session) return res.status(404).send('Session not found');
  try {
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (user) {
      await prisma.user.update({ where: { id: session.userId }, data: { credits: user.credits + session.credits } });
    }
    devSessions.delete(sessionId);
    // Redirect back to dashboard (frontend) — use absolute path if frontend hosted elsewhere
    return res.redirect('/dashboard');
  } catch (err) {
    return res.status(500).send('Failed to complete session');
  }
});
