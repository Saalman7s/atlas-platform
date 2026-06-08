-- AlterEnum: Add advertising revenue sources
ALTER TYPE "RevenueSource" ADD VALUE IF NOT EXISTS 'ADVERTISING_FEE';
ALTER TYPE "RevenueSource" ADD VALUE IF NOT EXISTS 'PROMOTION_REVENUE';
