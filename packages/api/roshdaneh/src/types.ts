export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'

export type AttendanceRecordInput = {
  membershipId: string
  status: AttendanceStatus
  lateMinutes?: number | null
  arrivalTime?: string
  note?: string
}

export type AttendanceSessionInput = {
  clubId: string
  title: string
  sessionDate: string
  startTime?: string
  records: AttendanceRecordInput[]
}

export type AttendanceClubMember = {
  id: string
  role: string
  user: { id: string; name: string }
}

export type AttendanceClub = {
  id: string
  name: string
  lateThresholdMinutes: number
  canAssignMemberRoles: boolean
  members: AttendanceClubMember[]
}

export type AttendanceSessionRecord = {
  id: string
  membershipId: string
  status: AttendanceStatus
  lateMinutes: number | null
  note: string | null
  membership: { user: { name: string } }
}

export type AttendanceSession = {
  id: string
  clubId: string
  title: string
  sessionDate: string
  version: number
  createdAt: string
  club: { name: string }
  createdBy: { id: string; name: string }
  records: AttendanceSessionRecord[]
}

export type AttendanceOverview = {
  clubs: AttendanceClub[]
  sessions: AttendanceSession[]
  canCreateClub: boolean
}

export type CreatedAttendanceSession = {
  id: string
  title: string
  sessionDate: string
  version: number
}

export type CreateAttendanceResponse = {
  session: CreatedAttendanceSession
}

export type MobileNotification = {
  id: string
  type: string
  title?: string
  snippet?: string
  url?: string
  isRead: boolean
  createdAt: string
}

export type NotificationInbox = {
  notifications: MobileNotification[]
  unreadCount: number
}

export type MobileProfile = {
  id: string
  name: string
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  phone: string | null
  email: string
  role: string
  createdAt: string
}

export type MobileProfileResponse = {
  profile: MobileProfile
}

export type MobileProfileUpdate = {
  displayName?: string
  bio?: string
  avatarUrl?: string | null
}

export type MobileClubSummary = {
  id: string
  name: string
  about: string | null
  city: string | null
  logoUrl: string | null
  managerName: string | null
  memberCount: number
  postCount: number
  unitCount: number
  challengeCount: number
  membershipStatus: string | null
}

export type MobileClubsResponse = {
  clubs: MobileClubSummary[]
}

export type MobileClubMember = {
  userId: string
  username: string
  displayName: string | null
  avatarUrl: string | null
  status: string
}

export type MobileClubDetail = {
  id: string
  name: string
  about: string | null
  city: string | null
  logoUrl: string | null
  managerName: string | null
  myStatus: string | null
  isManager: boolean
  memberCount: number
  members: MobileClubMember[]
  units: { id: string; title: string; kind: string; about: string | null }[]
  challenges: { id: string; title: string; description: string | null; points: number }[]
}

export type MobileClubResponse = {
  club: MobileClubDetail
}

export type NotificationChannel = 'inapp' | 'sms' | 'bale' | 'ita' | 'rubika'

export type NotificationEventType = 'attendance' | 'itekaf' | 'message' | 'payment'

export type NotificationPreferences = Record<NotificationEventType, NotificationChannel[]>

export type NotificationPreferencesResponse = {
  preferences: NotificationPreferences
}
