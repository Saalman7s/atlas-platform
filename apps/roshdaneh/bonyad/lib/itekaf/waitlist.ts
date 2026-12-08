/** Promote one FIFO waitlisted applicant after an active seat is released. */
export function shouldPromoteItekafWaitlist(input: {
  capacity: number | null
  activeApplications: number
  waitlistedApplications: number
}): boolean {
  return input.capacity !== null
    && input.activeApplications < input.capacity
    && input.waitlistedApplications > 0
}
