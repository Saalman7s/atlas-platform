export function canRemoveActiveOwner(role: string, activeOtherOwners: number): boolean {
  return role !== 'OWNER' || activeOtherOwners > 0
}
