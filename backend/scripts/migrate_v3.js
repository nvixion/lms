require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runMigration() {
  console.log('Running Migration v3 (Module prerequisites & locking)...');
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Module"
      ADD COLUMN IF NOT EXISTS "isLockedByDefault" BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS "prerequisiteModuleId" TEXT REFERENCES "Module"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    `);

    console.log('✅ Migration v3 executed successfully!');
  } catch (err) {
    console.error('Migration v3 error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
