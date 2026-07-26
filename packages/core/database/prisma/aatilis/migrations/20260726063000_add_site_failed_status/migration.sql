-- AlterEnum: add FAILED value to SiteStatus
ALTER TYPE "SiteStatus" ADD VALUE IF NOT EXISTS 'FAILED';
