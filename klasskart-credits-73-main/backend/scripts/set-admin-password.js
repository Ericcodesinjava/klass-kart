const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateAdminPassword() {
  try {
    const hashedPassword = await bcrypt.hash('Kannan', 10);
    const updated = await prisma.user.update({
      where: { email: 'admin@klasskart.local' },
      data: { password: hashedPassword },
    });
    console.log('✓ Admin password updated successfully');
    console.log('Email:', updated.email);
    console.log('Password hash:', updated.password.substring(0, 20) + '...');
  } catch (err) {
    console.error('Error updating admin password:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

updateAdminPassword();
