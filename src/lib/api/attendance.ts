import api from './client'

export interface AttendanceRecord {
  id: string
  person_id: string
  user_id: string | null
  staff_name: string
  recorded_by_name: string
  store_id: string | null
  store_name: string | null
  work_date: string
  status: 'present' | 'absent' | 'leave' | 'off'
  check_in_at: string | null
  check_out_at: string | null
  expected_start: string
  expected_end: string
  grace_minutes: number
  late_minutes: number
  early_minutes: number
  worked_minutes: number
  late: boolean
  left_early: boolean
  notes: string | null
  source: 'self' | 'owner' | 'register'
  amended: boolean
  version: number
  created_at: string
  updated_at: string
}

export interface AttendanceSettings {
  work_start: string
  work_end: string
  grace_minutes: number
  work_days: number[] // 1 = Monday … 7 = Sunday
}

export interface TeamMember {
  person_id: string
  user_id: string | null
  name: string
  role: string // 'owner', 'staff', or '' for people without an OgaOS login
  job_title: string | null
  has_pin: boolean
  record: AttendanceRecord | null
}

export interface AttendanceToday {
  date: string
  work_day: boolean
  settings: AttendanceSettings
  mine: AttendanceRecord | null
  team?: TeamMember[]
}

export interface AttendanceSummaryRow {
  person_id: string
  user_id: string | null
  name: string
  present: number
  late: number
  left_early: number
  absent: number
  leave: number
  worked_minutes: number
  late_minutes: number
}

export interface Amendment {
  id: string
  action: 'created' | 'updated'
  reason: string
  changed_by: string
  before: Partial<AttendanceRecord> | null
  after: Partial<AttendanceRecord>
  created_at: string
}

type Envelope<T> = { data: T; message?: string }

export const getToday = async () => (await api.get<Envelope<AttendanceToday>>('/attendance/today')).data.data
export const checkIn = async (body: { store_id?: string; notes?: string }) =>
  (await api.post<Envelope<AttendanceRecord>>('/attendance/check-in', body)).data
export const checkOut = async (body: { notes?: string }) =>
  (await api.post<Envelope<AttendanceRecord>>('/attendance/check-out', body)).data
export const listRecords = async (params: { from: string; to: string; person_id?: string; store_id?: string }) =>
  (await api.get<Envelope<AttendanceRecord[]>>('/attendance/records', { params })).data.data ?? []
export const getSummary = async (params: { from: string; to: string }) =>
  (await api.get<Envelope<{ from: string; to: string; staff: AttendanceSummaryRow[] }>>('/attendance/summary', { params })).data.data
export const getSettings = async () => (await api.get<Envelope<AttendanceSettings>>('/attendance/settings')).data.data
export const saveSettings = async (s: AttendanceSettings) => (await api.put<Envelope<AttendanceSettings>>('/attendance/settings', s)).data

export interface RecordInput {
  status?: AttendanceRecord['status']
  check_in_at?: string | null
  check_out_at?: string | null
  clear_check_out?: boolean
  store_id?: string | null
  notes?: string
  reason: string
}
export const createRecord = async (body: RecordInput & { person_id: string; work_date: string }) =>
  (await api.post<Envelope<AttendanceRecord>>('/attendance/records', body)).data
export const amendRecord = async (id: string, body: RecordInput & { version: number }) =>
  (await api.patch<Envelope<AttendanceRecord>>(`/attendance/records/${id}`, body)).data
export const listAmendments = async (id: string) =>
  (await api.get<Envelope<Amendment[]>>(`/attendance/records/${id}/amendments`)).data.data ?? []

// ── Shared register ──────────────────────────────────────────────────────

export interface RegisterToday {
  date: string
  now: string
  work_day: boolean
  settings: AttendanceSettings
  pin_required: boolean
  team: TeamMember[]
}
export interface RegisterSettings {
  mode: 'everyone' | 'chosen'
  user_ids: string[]
  pin_required: boolean
}
export interface AttendancePerson {
  id: string
  user_id: string | null
  name: string
  phone: string | null
  job_title: string | null
  role: string
  has_login: boolean
  has_pin: boolean
  is_active: boolean
  created_at: string
}
export const getRegister = async () => (await api.get<Envelope<RegisterToday>>('/attendance/register')).data.data
export const registerClockIn = async (personId: string, body: { pin?: string; notes?: string }) =>
  (await api.post<Envelope<AttendanceRecord>>(`/attendance/register/${personId}/clock-in`, body)).data
export const registerClockOut = async (personId: string, body: { pin?: string; notes?: string }) =>
  (await api.post<Envelope<AttendanceRecord>>(`/attendance/register/${personId}/clock-out`, body)).data
export const getRegisterSettings = async () => (await api.get<Envelope<RegisterSettings>>('/attendance/register/settings')).data.data
export const saveRegisterSettings = async (s: RegisterSettings) =>
  (await api.put<Envelope<RegisterSettings>>('/attendance/register/settings', s)).data
export const listPeople = async () => (await api.get<Envelope<AttendancePerson[]>>('/attendance/people')).data.data ?? []
export const addPerson = async (body: { name: string; phone?: string; job_title?: string }) =>
  (await api.post<Envelope<AttendancePerson>>('/attendance/people', body)).data
export const updatePerson = async (id: string, body: { name?: string; phone?: string; job_title?: string; is_active?: boolean }) =>
  (await api.patch<Envelope<AttendancePerson>>(`/attendance/people/${id}`, body)).data
export const setPersonPin = async (id: string, pin: string) =>
  (await api.put<Envelope<AttendancePerson>>(`/attendance/people/${id}/pin`, { pin })).data

export const SOURCE_LABEL: Record<AttendanceRecord['source'], string> = {
  self: 'Checked in on their own phone',
  owner: 'Added by the owner',
  register: 'Clocked on the shared register',
}

export const STATUS_LABEL: Record<AttendanceRecord['status'], string> = {
  present: 'Present',
  absent: 'Absent',
  leave: 'On leave',
  off: 'Day off',
}

export const hm = (minutes: number) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
export const clock = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' }) : '—'
