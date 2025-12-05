-- Create enum types for Role and InstructorApplication status
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN', 'INSTRUCTOR');
CREATE TYPE "ApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- Add role column to existing User table
ALTER TABLE "public"."User" ADD COLUMN "role" "Role" NOT NULL DEFAULT 'USER';

-- Create InstructorApplication table
CREATE TABLE "public"."InstructorApplication" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "experience" TEXT NOT NULL,
    "samples" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "ApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InstructorApplication_pkey" PRIMARY KEY ("id")
);

-- Add FK constraint linking to User
ALTER TABLE "public"."InstructorApplication" ADD CONSTRAINT "InstructorApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Make Class arrays non-null and default to empty arrays
ALTER TABLE "public"."Class" ALTER COLUMN "learningOutcomes" SET DEFAULT ARRAY[]::TEXT[];
UPDATE "public"."Class" SET "learningOutcomes" = ARRAY[]::TEXT[] WHERE "learningOutcomes" IS NULL;
ALTER TABLE "public"."Class" ALTER COLUMN "learningOutcomes" SET NOT NULL;

ALTER TABLE "public"."Class" ALTER COLUMN "requirements" SET DEFAULT ARRAY[]::TEXT[];
UPDATE "public"."Class" SET "requirements" = ARRAY[]::TEXT[] WHERE "requirements" IS NULL;
ALTER TABLE "public"."Class" ALTER COLUMN "requirements" SET NOT NULL;
