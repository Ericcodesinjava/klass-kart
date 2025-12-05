-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "interests" TEXT[] DEFAULT ARRAY[]::TEXT[];
