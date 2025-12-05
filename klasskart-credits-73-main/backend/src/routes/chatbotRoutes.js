const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Helper: normalize text
function normalizeMessage(msg) {
  if (!msg || typeof msg !== 'string') return '';
  return msg.toLowerCase().trim();
}

// Helper: detect intent using simple keyword matching
function detectIntent(text) {
  const intents = {
    GREETING: ['hi', 'hello', 'hey'],
    CREDITS: ['credit', 'credits'],
    FIND_CLASS_BY_CATEGORY: ['yoga', 'fitness', 'dance', 'music', 'cooking'],
    RECOMMEND_CLASSES: ['recommend', 'suggestion', 'suggest', 'recommendation'],
    NEXT_CLASS: ['next class', 'upcoming booking', 'upcoming class', 'next booking'],
    HELP: ['help', 'what can you do']
  };

  // Order matters for priority
  const ordered = ['GREETING', 'HELP', 'CREDITS', 'NEXT_CLASS', 'RECOMMEND_CLASSES', 'FIND_CLASS_BY_CATEGORY'];

  // For category intent we want to detect which category matched
  const categories = intents.FIND_CLASS_BY_CATEGORY;

  for (const name of ordered) {
    const kws = intents[name];
    for (const kw of kws) {
      if (text.includes(kw)) {
        if (name === 'FIND_CLASS_BY_CATEGORY') {
          // return the matching category (first match)
          const matched = categories.find(c => text.includes(c));
          return { intent: name, matched }; 
        }
        return { intent: name, matched: kw };
      }
    }
  }

  return { intent: 'FALLBACK' };
}

// Helper: format nextSession date
function formatSessionDate(date) {
  if (!date) return 'TBA';
  try {
    const d = new Date(date);
    const datePart = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const timePart = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
    return `${datePart}, ${timePart}`; // e.g. 12 Aug, 10:00
  } catch (e) {
    return String(date);
  }
}

// Helper: build a readable reply listing classes (limited length)
function buildClassListReply(header, classes) {
  if (!classes || classes.length === 0) return `${header}\nNo classes found.`;

  const lines = [header];
  classes.forEach((c, i) => {
    const idx = i + 1;
    const title = c.title || 'Untitled class';
    const credits = c.credits != null ? c.credits : 'N/A';
    const category = c.category || 'N/A';
    const duration = c.duration || 'N/A';
    const location = c.location || 'Online';
    const rating = c.rating != null ? `Rating: ${c.rating}` : '';
    const nextSession = formatSessionDate(c.nextSession);

    const instructor = c.instructor || {};
    const instrName = instructor.name || 'TBA';
    const instrTitle = instructor.title ? `(${instructor.title})` : '';
    const instrExp = instructor.experience ? `${instructor.experience} experience` : '';

    lines.push(`${idx}. ${title} (Credits: ${credits})`);
    lines.push(`   Category: ${category}   ${rating}`.trim());
    lines.push(`   Instructor: ${instrName} ${instrTitle}${instrExp ? ' — ' + instrExp : ''}`.trim());
    lines.push(`   Duration: ${duration} | Location: ${location}`);
    lines.push(`   Next session: ${nextSession}`);
  });

  return lines.join('\n');
}

/**
 * Rule-based chatbot endpoint
 * POST /api/chat
 * Body: { message, userId }
 * Returns: { reply: string, data?: any }
 *
 * Behavior (rule-based, no AI):
 * - If message contains "credits" (case-insensitive) -> return user's credits (requires userId)
 * - If message contains a category keyword (cooking, yoga, dance, fitness, music) -> return matching classes
 * - Otherwise return a short help reply
 */
router.post('/api/chat', async (req, res) => {
  try {
    const { message, userId } = req.body || {};

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ reply: 'Please send a text message in the request body: { message, userId }' });
    }

    // 1) Normalize message
    const text = normalizeMessage(message);

    // 2) detect intent
    const { intent, matched } = detectIntent(text);

    // GREETING
    if (intent === 'GREETING') {
      return res.json({
        reply:
          'Hey there! 👋 I am the KlassKart assistant. I can help you check credits, find classes by category (yoga, music, cooking, dance, fitness), recommend popular classes, and tell you your next booked class. Ask things like "how many credits do I have", "show yoga classes", or "recommend classes".'
      });
    }

    // HELP
    if (intent === 'HELP') {
      return res.json({
        reply:
          'You can ask me a few things (rule-based):\n- Check your credits: "how many credits do I have" (include userId)\n- Find classes by category: "show yoga classes"\n- Recommend classes: "recommend" or "suggest classes"\n- Upcoming booking / next class: "next class" (include userId)'
      });
    }

    // CREDITS
    if (intent === 'CREDITS') {
      if (!userId) {
        return res.status(400).json({ reply: 'To check credits please include userId in the request body.' });
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) return res.status(404).json({ reply: `User not found for id: ${userId}` });

      const credits = user.credits ?? 0;
      return res.json({ reply: `You have ${credits} credits.`, data: { credits } });
    }

    // FIND_CLASS_BY_CATEGORY
    if (intent === 'FIND_CLASS_BY_CATEGORY' && matched) {
      const cat = matched;
      const classes = await prisma.class.findMany({
        where: { category: { contains: cat, mode: 'insensitive' } },
        orderBy: { rating: 'desc' },
        take: 5,
        select: { id: true, title: true, category: true, credits: true, duration: true, location: true, nextSession: true, rating: true, instructor: { select: { name: true, title: true, experience: true } } }
      });

      if (!classes || classes.length === 0) {
        return res.json({ reply: `I couldn't find any ${cat} classes right now.`, data: [] });
      }

      // Build a friendly, human-readable reply
      const header = `Here are some ${cat} classes you might like:`;
      const reply = buildClassListReply(header, classes);
      // Add optional action to help frontend navigate to the first class
      const action = classes && classes.length > 0 ? { action: { type: 'NAVIGATE', classId: classes[0].id } } : {};
      return res.json(Object.assign({ reply, data: classes }, action));
    }

    // RECOMMEND_CLASSES
    if (intent === 'RECOMMEND_CLASSES') {
      // If a category is present too, recommend top classes in that category
      const categories = ['cooking', 'yoga', 'dance', 'fitness', 'music'];
      const foundCategory = categories.find(c => text.includes(c));

      // Try upcoming classes first
      if (foundCategory) {
        const classes = await prisma.class.findMany({
          where: { category: { contains: foundCategory, mode: 'insensitive' } },
          orderBy: [{ rating: 'desc' }, { nextSession: 'asc' }],
          take: 5,
          select: { id: true, title: true, rating: true, nextSession: true, category: true, credits: true, duration: true, location: true, instructor: { select: { name: true, title: true, experience: true } } }
        });

        if (classes && classes.length > 0) {
          const header = `Here are top ${foundCategory} classes you might like:`;
          const reply = buildClassListReply(header, classes);
          const action = classes && classes.length > 0 ? { action: { type: 'NAVIGATE', classId: classes[0].id } } : {};
          return res.json(Object.assign({ reply, data: classes }, action));
        }
      }

      // Fallback: top-rated or upcoming classes
      const now = new Date();
      let classes = await prisma.class.findMany({
        where: { nextSession: { gte: now } },
        orderBy: [{ rating: 'desc' }, { nextSession: 'asc' }],
        take: 5,
        select: { id: true, title: true, rating: true, nextSession: true, category: true, credits: true, duration: true, location: true, instructor: { select: { name: true, title: true, experience: true } } }
      });

      if (!classes || classes.length === 0) {
        classes = await prisma.class.findMany({
          orderBy: { rating: 'desc' },
          take: 5,
          select: { id: true, title: true, rating: true, nextSession: true, category: true, credits: true, duration: true, location: true, instructor: { select: { name: true, title: true, experience: true } } }
        });
      }

      if (!classes || classes.length === 0) {
        return res.json({ reply: "I don't have class recommendations at the moment.", data: [] });
      }

      const header = 'Here are some recommended classes for you:';
      const reply = buildClassListReply(header, classes);
      const action = classes && classes.length > 0 ? { action: { type: 'NAVIGATE', classId: classes[0].id } } : {};
      return res.json(Object.assign({ reply, data: classes }, action));
    }

    // NEXT_CLASS
    if (intent === 'NEXT_CLASS') {
      if (!userId) {
        return res.status(400).json({ reply: 'To find your next class please include userId in the request body.' });
      }

      const now = new Date();
      const booking = await prisma.booking.findFirst({
        where: {
          userId: userId,
          status: 'confirmed',
          class: { nextSession: { gt: now } }
        },
        include: { class: true },
        orderBy: { class: { nextSession: 'asc' } }
      });

      if (!booking) return res.json({ reply: "You don't have any upcoming booked classes.", data: null });

      const nxt = booking.class;
      return res.json({ reply: `Your next class is "${nxt.title}" on ${nxt.nextSession.toISOString()}.`, data: { class: { id: nxt.id, title: nxt.title, nextSession: nxt.nextSession } } });
    }

    // Fallback
    if (intent === 'FALLBACK') {
      return res.json({ reply: "Sorry, I didn't understand that. I can help with credits, finding classes, recommending classes, and your next booking — try: 'help' to see examples." });
    }
  } catch (err) {
    console.error('[chatbot] error:', err);
    return res.status(500).json({ reply: 'Internal server error', data: { error: err.message } });
  }
});

module.exports = router;
