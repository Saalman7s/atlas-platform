-- Fix invalid createdById references in Personnel table
-- Set createdById to NULL for any Personnel records that reference non-existent Users
UPDATE "Personnel"
SET "createdById" = NULL
WHERE "createdById" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "User" WHERE "User"."id" = "Personnel"."createdById"
  );
