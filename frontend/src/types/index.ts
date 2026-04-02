export interface User {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'sales_director' | 'sales_manager' | 'sales_hunter'
  tenant_id: string
  is_active: boolean
  avatar_url?: string
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  token_type: string
  user: User
}

export interface Lead {
  id: string
  source: string
  source_reference?: string
  company_name?: string
  contact_name: string
  contact_email?: string
  contact_phone?: string
  location_city?: string
  location_state?: string
  stage: string
  priority: string
  estimated_value?: number
  currency: string
  product_interest: string[]
  assigned_hunter_id?: string
  assigned_at?: string
  assignment_sla_deadline?: string
  first_response_sla_deadline?: string
  first_responded_at?: string
  duplicate_flag: boolean
  escalation_flag?: boolean
  notes?: string
  tags: string[]
  territory_id?: string
  store_id?: string
  customer_id?: string
  next_action_date?: string
  next_action_note?: string
  created_at: string
  updated_at: string
}

export interface Hunter {
  id: string
  user_id: string
  full_name?: string
  email?: string
  manager_id?: string
  employee_code?: string
  base_city?: string
  specializations: string[]
  max_active_leads: number
  is_available: boolean
  capacity_limit?: number
  active_leads_count: number
  created_at: string
}

export interface Order {
  id: string
  order_number: string
  order_date: string
  customer_id: string
  hunter_id?: string
  store_id?: string
  territory_id?: string
  order_type: string
  status: string
  total_amount?: number
  total_discount?: number
  discount_pct?: number
  currency: string
  submitted_at?: string
  approved_at?: string
  rejected_at?: string
  created_at: string
  updated_at: string
}

export interface Approval {
  id: string
  entity_type: string
  entity_id: string
  status: string
  requested_by: string
  assigned_to?: string
  decided_by?: string
  decided_at?: string
  decision_notes?: string
  rework_instructions?: string
  created_at: string
}

export interface Territory {
  id: string
  name: string
  code?: string
  region?: string
  parent_territory_id?: string
  is_active: boolean
  created_at: string
}

export interface Store {
  id: string
  territory_id?: string
  name: string
  code?: string
  channel?: string
  city?: string
  state?: string
  is_active: boolean
  created_at: string
}

export interface Product {
  id: string
  design_code?: string
  product_name: string
  category_id?: string
  occasion?: string
  gender?: string
  description?: string
  image_url?: string
  is_active: boolean
  is_sellable: boolean
  status: string
  created_at: string
  updated_at: string
}

export interface ProductVariant {
  id: string
  variant_sku: string
  karat?: string
  metal_type?: string
  gross_weight_gm: number
  gold_amount: number
  diamond_quality?: string
  total_carats: number
  diamond_amount: number
  making_charges: number
  base_price: number
  selling_price: number
}

export interface Notification {
  id: string
  type: string
  title: string
  body?: string
  severity: string
  entity_type?: string
  entity_id?: string
  action_url?: string
  is_read: boolean
  created_at: string
}

export interface DashboardData {
  total_leads: number
  unassigned_leads: number
  sla_breaches: number
  pipeline_value: number
  pending_approvals: number
  leads_won_this_month: number
  revenue_this_month: number
  active_hunters: number
  leads_by_stage: Record<string, number>
  recent_activities: any[]
  top_hunters: any[]
  stale_leads_count: number
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface DiscountRule {
  id: string
  name: string
  rule_type: string
  scope_type?: string
  conditions: Record<string, any>
  discount_type: string
  discount_value: number
  max_discount_pct?: number
  requires_approval_above_pct?: number
  effective_from: string
  effective_to?: string
  priority: number
  is_active: boolean
  is_stackable?: boolean
  created_at: string
}

export interface PriceList {
  id: string
  name: string
  currency: string
  effective_from: string
  effective_to?: string
  is_default: boolean
  is_active: boolean
  created_at: string
}

export interface Alert {
  type: string
  severity: string
  title: string
  entity_type: string
  entity_id: string
  created_at: string
}

export interface AuditLogEntry {
  id: string
  user_id: string
  action: string
  entity_type: string
  entity_id: string
  old_values?: Record<string, any>
  new_values?: Record<string, any>
  created_at: string
}

export interface HunterAnalytics {
  hunter_id: string
  name: string
  employee_code?: string
  is_available: boolean
  max_active_leads: number
  total_leads: number
  active_leads: number
  won: number
  lost: number
  stale_leads: number
  revenue: number
  conversion_rate: number
  stale_ratio: number
}

export interface DiscountAnalytics {
  total_orders: number
  discounted_orders: number
  avg_discount_pct: number
  total_discount_given: number
  by_hunter: Array<{
    hunter_id: string
    orders: number
    avg_discount_pct: number
    total_discount: number
  }>
}

export interface TerritoryDetails {
  territory_id: string
  name: string
  region?: string
  is_active: boolean
  total_leads: number
  won_leads: number
  stale_leads: number
  conversion_rate: number
  revenue: number
}

export interface StoreDetails {
  store_id: string
  name: string
  channel?: string
  total_leads: number
  won_leads: number
  conversion_rate: number
  revenue: number
}

export interface LeadFilters {
  search?: string
  stage?: string
  priority?: string
  hunter_id?: string
  territory_id?: string
  store_id?: string
  source?: string
  unassigned?: boolean
  stale?: boolean
  page?: number
  page_size?: number
}

export interface OrderWithApproval extends Order {
  hunter_name?: string
  customer_name?: string
  order_lines?: OrderLine[]
  approval?: Approval
}

export interface OrderLine {
  id: string
  order_id: string
  product_id?: string
  product_name?: string
  variant_id?: string
  variant_sku?: string
  quantity: number
  unit_price: number
  selling_price: number
  discount_pct?: number
  discount_amount?: number
  gold_amount?: number
  diamond_amount?: number
  making_charges?: number
  karat?: string
  metal_type?: string
  diamond_quality?: string
  total_carats?: number
}
