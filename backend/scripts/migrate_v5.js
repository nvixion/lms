require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runMigration() {
  console.log('Running Migration v5 (googleId & authProvider on User)...');
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "User"
      ADD COLUMN IF NOT EXISTS "googleId" TEXT;
    `);
    console.log('- User.googleId added/verified');

    await prisma.$executeRawUnsafe(`
      ALTER TABLE "User"
      ADD COLUMN IF NOT EXISTS "authProvider" TEXT NOT NULL DEFAULT 'LOCAL';
    `);
    console.log('- User.authProvider added/verified');

    await prisma.$executeRawUnsafe(`
      ALTER TABLE "User"
      ALTER COLUMN "passwordHash" DROP NOT NULL;
    `);
    console.log('- User.passwordHash set to nullable');

    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "User_googleId_key" ON "User"("googleId");
    `);
    console.log('- User.googleId unique index created/verified');

    console.log('✅ Migration v5 executed successfully!');
  } catch (err) {
    console.error('Migration v5 error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
