require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runMigration() {
  console.log('Running Migration v4 (AuditLog & randomizeQuestions)...');
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Assessment"
      ADD COLUMN IF NOT EXISTS "randomizeQuestions" BOOLEAN NOT NULL DEFAULT false;
    `);
    console.log('- Assessment.randomizeQuestions added/verified');

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AuditLog" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "actorId" TEXT,
        "action" TEXT NOT NULL,
        "targetType" TEXT NOT NULL,
        "targetId" TEXT NOT NULL,
        "summary" TEXT NOT NULL,
        "metadata" JSONB DEFAULT '{}',
        "ipAddress" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
      );
    `);
    console.log('- AuditLog table created/verified');

    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "AuditLog_action_idx" ON "AuditLog"("action");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "AuditLog_actorId_idx" ON "AuditLog"("actorId");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");`);
    console.log('- AuditLog indices created/verified');

    console.log('✅ Migration v4 executed successfully!');
  } catch (err) {
    console.error('Migration v4 error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
