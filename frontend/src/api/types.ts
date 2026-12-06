// Shapes returned by the backend (backend/accountable/schemas.py and services/dashboard.py).

export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type ContactStatus = 'lead' | 'qualified' | 'customer'
export type ActivityType = 'note' | 'call' | 'email' | 'stage_change'
export type LoggedType = Exclude<ActivityType, 'stage_change'>

export interface Ref {
  id: number
  name: string
}

export interface Organization {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  open_deal_count: number
  open_value: number
  created_at: string
  updated_at: string
}

export interface Contact {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  organization_id: number | null
  organization_name: string | null
  status: ContactStatus
  created_at: string
  updated_at: string
}

export interface Deal {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  main_contact_id: number | null
  main_contact_name: string | null
  stage: Stage
  value: number
  probability: number
  expected_revenue: number
  close_date: string | null
  closed_reason: string | null
  position: number
  is_late: boolean
  created_at: string
  updated_at: string
}

export interface Activity {
  id: number
  type: ActivityType
  description: string
  occurred_at: string
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
  subject_label: string
  follow_up_date: string | null
  follow_up_done: boolean
  created_at: string
  updated_at: string
}

export interface OrganizationDetail extends Organization {
  contacts: Contact[]
  deals: Deal[]
}

export interface ContactDetail extends Contact {
  organization: Ref | null
  deals: Deal[]
  timeline: Activity[]
}

export interface DealDetail extends Deal {
  timeline: Activity[]
}

export type RecordKind = 'organization' | 'contact' | 'deal'

export interface DeleteImpact {
  name: string
  contacts: number
  deals: number
  activities: number
}

export interface PipelineColumn {
  stage: Stage
  label: string
  count: number
  total_value: number
  expected_revenue: number
  deals: Deal[]
}

export interface Pipeline {
  columns: PipelineColumn[]
  open_count: number
  open_value: number
  open_expected_revenue: number
  late_count: number
}

export interface ClosedSummary {
  won_value: number
  won_count: number
  lost_count: number
  win_rate: number | null
}

export interface FollowUp extends Activity {
  follow_up_date: string
  due_state: 'overdue' | 'today' | 'upcoming'
  due_in_days: number
}

export interface Dashboard {
  today: string
  revenue: ClosedSummary & { previous: ClosedSummary }
  months: { month: string; revenue_won: number; deals_won: number; deals_lost: number }[]
  open: {
    value: number
    count: number
    late_count: number
    expected_revenue: number
    by_stage: {
      stage: Stage
      label: string
      count: number
      value: number
      expected_revenue: number
    }[]
    closing_soon: Deal[]
  }
  funnel: {
    stage: Stage
    label: string
    count: number
    value: number
    share_of_previous: number | null
  }[]
  follow_ups: FollowUp[]
  recent_activity: Activity[]
}

// Request bodies
export interface OrganizationInput {
  name: string
  website?: string | null
  industry?: string | null
  notes?: string | null
}

export interface ContactInput {
  name: string
  email?: string | null
  phone?: string | null
  job_title?: string | null
  organization_id?: number | null
  status?: ContactStatus
}

export interface DealInput {
  name: string
  organization_id: number
  main_contact_id?: number | null
  stage: Stage
  value: number
  probability?: number | null
  close_date?: string | null
  closed_reason?: string | null
}

export interface ActivityInput {
  type: LoggedType
  description: string
  occurred_at: string
  contact_id?: number | null
  deal_id?: number | null
  follow_up_date?: string | null
  follow_up_done?: boolean
}

export interface MoveInput {
  stage: Stage
  index: number
  closed_reason?: string | null
}
