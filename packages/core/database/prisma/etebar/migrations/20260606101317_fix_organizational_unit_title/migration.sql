-- AlterTable: OrganizationalUnit - Rename 'name' to 'title'
-- This fixes the schema mismatch between database and Prisma schema
ALTER TABLE "OrganizationalUnit" RENAME COLUMN "name" TO "title";

-- Note: All foreign keys already exist and are correct:
-- - Personnel.createdById -> User.id (with ON DELETE SET NULL)
-- - Personnel.userId -> User.id (with ON DELETE SET NULL)
-- - Personnel.organizationalUnitId -> OrganizationalUnit.id (with ON DELETE SET NULL)
-- - OrganizationalUnit.organizationId -> Organization.id
-- - OrganizationalUnit.parentId -> OrganizationalUnit.id (with ON DELETE SET NULL)
