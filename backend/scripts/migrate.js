require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runMigration() {
  console.log('Running migration...');
  try {
    // 1. Create Enums if not exist
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        CREATE TYPE "NotificationType" AS ENUM ('MENTOR_FEEDBACK', 'REVIEW_UPDATE', 'OVERDUE_ASSESSMENT', 'OVERDUE_MILESTONE', 'UPCOMING_DEADLINE');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        CREATE TYPE "CapstoneStage" AS ENUM ('PRD_SIGNOFF', 'DESIGN_REVIEW', 'MVP_DEMO', 'MIDPOINT_REVIEW', 'FINAL_DEMO');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        CREATE TYPE "CapstoneReviewStatus" AS ENUM ('NOT_STARTED', 'SUBMITTED', 'CHANGES_REQUESTED', 'APPROVED');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // 2. Create Notification Table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Notification" (
        "id" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "type" "NotificationType" NOT NULL,
        "title" TEXT NOT NULL,
        "message" TEXT NOT NULL,
        "link" TEXT,
        "isRead" BOOLEAN NOT NULL DEFAULT false,
        "metadata" JSONB,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Create NotificationPreference Table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "NotificationPreference" (
        "id" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL UNIQUE REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "mentorFeedback" BOOLEAN NOT NULL DEFAULT true,
        "reviewUpdates" BOOLEAN NOT NULL DEFAULT true,
        "overdueAssessments" BOOLEAN NOT NULL DEFAULT true,
        "overdueMilestones" BOOLEAN NOT NULL DEFAULT true,
        "upcomingDeadlines" BOOLEAN NOT NULL DEFAULT true,
        "emailDigest" BOOLEAN NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. Create CapstoneProject Table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "CapstoneProject" (
        "id" TEXT PRIMARY KEY,
        "cohortId" TEXT NOT NULL REFERENCES "Cohort"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "title" TEXT NOT NULL,
        "projectScope" TEXT NOT NULL,
        "repoUrl" TEXT,
        "figmaUrl" TEXT,
        "liveDemoUrl" TEXT,
        "sprintPlans" JSONB NOT NULL DEFAULT '[]',
        "deliverables" JSONB NOT NULL DEFAULT '[]',
        "checkpoints" JSONB NOT NULL DEFAULT '[]',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. Create CapstoneReview Table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "CapstoneReview" (
        "id" TEXT PRIMARY KEY,
        "capstoneId" TEXT NOT NULL REFERENCES "CapstoneProject"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "stage" "CapstoneStage" NOT NULL,
        "status" "CapstoneReviewStatus" NOT NULL DEFAULT 'NOT_STARTED',
        "artifactUrl" TEXT,
        "notes" TEXT,
        "reviewerId" TEXT REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
        "feedback" TEXT,
        "score" DOUBLE PRECISION,
        "reviewedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "CapstoneReview_capstoneId_stage_key" UNIQUE ("capstoneId", "stage")
      );
    `);

    console.log('✅ Migration executed successfully!');
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
