require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runMigration() {
  console.log('Running Migration v2...');
  try {
    // 1. Lesson alterations
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Lesson"
      ADD COLUMN IF NOT EXISTS "isPublished" BOOLEAN NOT NULL DEFAULT true,
      ADD COLUMN IF NOT EXISTS "videoUrl" TEXT,
      ADD COLUMN IF NOT EXISTS "attachmentUrl" TEXT,
      ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1,
      ADD COLUMN IF NOT EXISTS "versionHistory" JSONB NOT NULL DEFAULT '[]';
    `);

    // 2. MilestoneSubmission alterations
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "MilestoneSubmission"
      ADD COLUMN IF NOT EXISTS "repoUrl" TEXT,
      ADD COLUMN IF NOT EXISTS "designUrl" TEXT,
      ADD COLUMN IF NOT EXISTS "fileUrl" TEXT,
      ADD COLUMN IF NOT EXISTS "signOffStatus" TEXT,
      ADD COLUMN IF NOT EXISTS "reviewHistory" JSONB NOT NULL DEFAULT '[]';
    `);

    // 3. LessonBookmark table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "LessonBookmark" (
        "id" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "lessonId" TEXT NOT NULL REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "LessonBookmark_userId_lessonId_key" UNIQUE ("userId", "lessonId")
      );
    `);

    // 4. LessonComment table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "LessonComment" (
        "id" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "lessonId" TEXT NOT NULL REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "content" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. Assessment table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Assessment" (
        "id" TEXT PRIMARY KEY,
        "title" TEXT NOT NULL,
        "description" TEXT,
        "type" TEXT NOT NULL,
        "trackId" TEXT REFERENCES "Track"("id") ON DELETE SET NULL ON UPDATE CASCADE,
        "moduleId" TEXT REFERENCES "Module"("id") ON DELETE SET NULL ON UPDATE CASCADE,
        "instructions" TEXT,
        "durationMinutes" INTEGER,
        "maxAttempts" INTEGER NOT NULL DEFAULT 1,
        "dueDate" TIMESTAMP(3),
        "allowLate" BOOLEAN NOT NULL DEFAULT true,
        "allowResubmit" BOOLEAN NOT NULL DEFAULT false,
        "questions" JSONB NOT NULL DEFAULT '[]',
        "rubricCriteria" JSONB NOT NULL DEFAULT '[]',
        "isPublished" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 6. AssessmentAttempt table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AssessmentAttempt" (
        "id" TEXT PRIMARY KEY,
        "assessmentId" TEXT NOT NULL REFERENCES "Assessment"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "attemptNumber" INTEGER NOT NULL,
        "answers" JSONB NOT NULL DEFAULT '{}',
        "fileUrl" TEXT,
        "notes" TEXT,
        "score" DOUBLE PRECISION,
        "maxScore" DOUBLE PRECISION,
        "isLate" BOOLEAN NOT NULL DEFAULT false,
        "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
        "criterionScores" JSONB NOT NULL DEFAULT '[]',
        "mentorFeedback" TEXT,
        "reviewerId" TEXT REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
        "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "gradedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 7. CompetencyAssessment table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "CompetencyAssessment" (
        "id" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "assessorId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "periodLabel" TEXT NOT NULL,
        "skills" JSONB NOT NULL DEFAULT '[]',
        "overallScore" DOUBLE PRECISION NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 8. PersonalDevelopmentPlan table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "PersonalDevelopmentPlan" (
        "id" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "title" TEXT NOT NULL,
        "targetRole" TEXT NOT NULL,
        "goals" JSONB NOT NULL DEFAULT '[]',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ Migration v2 executed successfully!');
  } catch (err) {
    console.error('Migration v2 error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
