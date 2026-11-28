export type UserRole = 'student' | 'technician' | 'admin';

export interface User {
  user_id: string;
  name: string;
  role: UserRole;
  email: string;
  department: string;
  avatar?: string;
}

export type PriorityLevel = 1 | 2 | 3 | 4 | 5;
export type PriorityCode = 'P5' | 'P4' | 'P3' | 'P2' | 'P1';

export type MaintenanceCategory =
  | 'Electricity'
  | 'Plumbing'
  | 'HVAC/AC'
  | 'Masonry'
  | 'Carpentry'
  | 'Housekeeping'
  | 'Paint'
  | 'Fire System'
  | 'Welder'
  | 'IT/Network'
  | 'General Facilities';

export type LocationType = 'Hostel' | 'Block' | 'Lecture Theatre' | 'CSED' | 'Library';

export type ComplaintStatus =
  | 'REGISTERED'
  | 'REVIEWED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED';

export type IncidentStatus =
  | 'OPEN'
  | 'TRIAGED'
  | 'IN_PROGRESS'
  | 'RESOLVED';

export type WorkOrderStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface PriorityExplanation {
  base_severity: number;
  urgency: number;
  affected_people: number;
  recurrence_count: number;
  asset_criticality: number;
  calculated_score: number;
  reason: string;
  is_safety_critical: boolean;
}

export interface Complaint {
  report_id: string;
  incident_id?: string;
  category: MaintenanceCategory;
  problem_type: string;
  description: string;
  location_id: string;
  location_type: LocationType;
  room_or_area?: string;
  asset_context?: string;
  base_severity: number;
  urgency: number;
  affected_people: number;
  recurrence_count: number;
  asset_criticality: number;
  ground_truth_priority: PriorityLevel;
  priority_reason?: string;
  reported_by: 'Student' | 'Technician' | 'Admin' | 'Faculty' | 'Staff';
  reported_at: string;
  status: ComplaintStatus;
  image_url?: string;
  duplicate_confidence?: number;
  is_duplicate_of?: string;
}

export interface Incident {
  incident_id: string;
  title: string;
  category: MaintenanceCategory;
  problem_type: string;
  location_id: string;
  location_type: LocationType;
  room_or_area?: string;
  asset_id?: string;
  priority: PriorityLevel;
  priority_code: PriorityCode;
  priority_reason: string;
  status: IncidentStatus;
  created_at: string;
  updated_at: string;
  complaint_ids: string[];
  complaints_count: number;
  affected_people_total: number;
  assigned_technician_id?: string;
  assigned_technician_name?: string;
  work_order_id?: string;
  predicted_recurrence_risk?: number; // 0-100 (demo)
  historical_failure_count?: number;
  is_clustered: boolean;
}

export interface WorkOrder {
  work_order_id: string;
  incident_id: string;
  technician_id?: string;
  technician_name?: string;
  category: MaintenanceCategory;
  priority: PriorityLevel;
  location: string;
  status: WorkOrderStatus;
  assigned_at?: string;
  started_at?: string;
  completed_at?: string;
  notes?: string;
  estimated_hours?: number;
}

export interface Asset {
  asset_id: string;
  building_id: string;
  location_type: LocationType;
  system_id: string;
  component_name: string;
  installation_date: string;
  criticality: number;
  status: 'OPERATIONAL' | 'AT_RISK' | 'MAINTENANCE_REQUIRED' | 'OFFLINE';
  last_maintenance_date: string;
  days_since_last_repair: number;
  previous_failures_count: number;
  average_repair_cost: number;
  risk_probability: number; // 0-100 (mock/demo)
  mtbf_days: number; // Mean Time Between Failures
  predicted_next_failure_days?: number;
  maintenance_history: {
    date: string;
    action: string;
    cost: number;
    technician: string;
  }[];
}

export interface OptimizationRecommendation {
  id: string;
  asset_id: string;
  asset_name: string;
  location: string;
  category: MaintenanceCategory;
  risk_score: number; // 0-100
  estimated_cost: number; // INR
  required_hours: number;
  expected_downtime_saved_hours: number;
  expected_cost_avoidance: number;
  roi_ratio: number;
  recommended_action: string;
  urgency_level: 'High' | 'Medium' | 'Low';
  selected_for_plan: boolean;
}

export interface OptimizationConstraints {
  available_technicians: number;
  available_labor_hours: number;
  total_budget: number;
  target_safety_coverage: number; // percentage
}

export interface TriageComparisonItem {
  id: string;
  title: string;
  category: MaintenanceCategory;
  location: string;
  reported_at: string;
  fcfs_rank: number;
  ai_priority_rank: number;
  priority_level: PriorityLevel;
  priority_code: PriorityCode;
  rank_delta: number; // positive = boosted by AI, negative = de-escalated
  boost_reason: string;
  is_safety_critical: boolean;
}
