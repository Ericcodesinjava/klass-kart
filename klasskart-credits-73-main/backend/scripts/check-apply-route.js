const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src', 'routes', 'teacherRoutes.js');
const src = fs.readFileSync(filePath, 'utf8');

function assert(cond, message) {
  if (!cond) {
    console.error('CHECK FAILED:', message);
    process.exit(2);
  }
}

assert(src.includes("status: 'PENDING'"), 'application create should explicitly include status: PENDING');
assert(src.includes("You already have a pending application"), 'should reject duplicate pending applications');
assert(src.includes("You are already an instructor"), 'should reject users who are already instructors');
assert(src.includes("res.status(201).json({ ok: true"), 'should return ok: true on success');

console.log('All checks passed for POST /apply route.');
