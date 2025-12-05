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

assert(src.includes('router.get("/applications"'), 'router.get("/applications" route not found');
assert(src.includes("applications: apps"), 'response should include applications: apps');
assert(src.includes('select: { id: true, name: true, email: true }'), 'should select user id, name, email');

console.log('All checks passed for /applications route.');
