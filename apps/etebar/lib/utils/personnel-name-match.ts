import { personNameMatches } from '@atlas/kyc/utils'

export function personnelNameMatches(
  inputFirstName: string,
  inputLastName: string,
  recordFirstName: string,
  recordLastName: string,
): boolean {
  return personNameMatches(`${inputFirstName} ${inputLastName}`, `${recordFirstName} ${recordLastName}`)
}
