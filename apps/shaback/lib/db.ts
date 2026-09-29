import { SystemSetting } from '@/app/models/system';

/**
 * Checks if a record is unique in a Prisma table.
 * @param table - Table name in Prisma schema.
 * @param fields - Fields to check for uniqueness.
 * @param exclude - Fields to exclude from the check.
 * @returns - `true` if unique, otherwise `false`.
 * @throws - Error if the table does not exist.
 */
export async function isUnique(
  table: string,
  fields: Record<string, unknown>,
  exclude?: Record<string, unknown>,
): Promise<boolean> {
  void table;
  void fields;
  void exclude;
  // Prisma has been removed from this project. Keep this helper as a no-op
  // for legacy demo components that still import it.
  return true;
}

/**
 * Fetches the first record from the `setting` table.
 * @returns - Settings with related `role` data or `null`.
 */
export async function getSettings(): Promise<SystemSetting | null> {
  // Prisma has been removed from this project.
  return null;
}
