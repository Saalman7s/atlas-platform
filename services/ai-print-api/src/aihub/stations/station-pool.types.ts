/** `GET /v1/stations` row shape (card ۳۵'s `must:`) — the "مدیر کارسپاری"
 * interface this design explicitly does not build, only exposes. */
export interface StationStatusDto {
  id: string;
  route: string;
  state: 'available' | 'cooldown' | 'busy';
  unavailableUntil?: string;
  lastUsedAt?: string;
}
