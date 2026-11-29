"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Complaint, 
  Incident, 
  Asset, 
  OptimizationRecommendation, 
  OptimizationConstraints, 
  User, 
  UserRole,
  PriorityLevel,
  PriorityCode,
  TriageComparisonItem,
  WorkOrderStatus
} from './types';
import { 
  INITIAL_COMPLAINTS, 
  INITIAL_INCIDENTS, 
  INITIAL_ASSETS, 
  INITIAL_OPTIMIZATION_RECOMMENDATIONS, 
  INITIAL_USERS 
} from './mock-data/benchmark-data';
import { parseComplaintText } from './ai-simulator';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  message: string;
}

interface AppContextType {
  currentUser: User;
  setCurrentUserRole: (role: UserRole) => void;
  complaints: Complaint[];
  incidents: Incident[];
  assets: Asset[];
  optimizationItems: OptimizationRecommendation[];
  constraints: OptimizationConstraints;
  triageMode: 'AI_PRIORITY' | 'FCFS';
  setTriageMode: (mode: 'AI_PRIORITY' | 'FCFS') => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  
  // Actions
  submitComplaint: (data: {
    description: string;
    location_id: string;
    location_type?: any;
    room_or_area?: string;
    image_url?: string;
    ai_title?: string;
  }) => Complaint;
  updateComplaint: (
    report_id: string,
    updates: {
      problem_type?: string;
      description?: string;
      location_id?: string;
      room_or_area?: string;
    }
  ) => void;
  deleteComplaint: (report_id: string) => void;
  assignTechnician: (incident_id: string, technician_id: string, technician_name: string) => void;
  updateIncidentStatus: (incident_id: string, status: Incident['status']) => void;
  updateIncidentPriority: (incident_id: string, priority: PriorityLevel, reason: string) => void;
  mergeAsDuplicate: (childIncidentId: string, parentIncidentId: string) => void;
  triggerAssetInspection: (asset_id: string, notes: string) => void;
  updateOptimizationConstraints: (newConstraints: Partial<OptimizationConstraints>) => void;
  toggleOptimizationPlanItem: (itemId: string) => void;
  generateOptimizationPlan: () => void;
  
  // Computed helpers
  getTriageComparison: () => TriageComparisonItem[];
  getKPIs: () => {
    openComplaints: number;
    openIncidents: number;
    p5CriticalCount: number;
    p4HighCount: number;
    avgResolutionTimeHours: number;
    duplicatesDetectedCount: number;
    costAvoidanceEstimated: number;
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USERS[0]); // Default to Admin
  const [complaints, setComplaints] = useState<Complaint[]>(INITIAL_COMPLAINTS);
  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_INCIDENTS);
  const [assets, setAssets] = useState<Asset[]>(INITIAL_ASSETS);
  const [optimizationItems, setOptimizationItems] = useState<OptimizationRecommendation[]>(INITIAL_OPTIMIZATION_RECOMMENDATIONS);
  const [constraints, setConstraints] = useState<OptimizationConstraints>({
    available_technicians: 6,
    available_labor_hours: 240,
    total_budget: 75000,
    target_safety_coverage: 95
  });
  const [triageMode, setTriageMode] = useState<'AI_PRIORITY' | 'FCFS'>('AI_PRIORITY');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [isHydrated, setIsHydrated] = useState(false);

  // Restore local state first, then prefer the shared Postgres-backed state when available.
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      try {
        const savedComplaints = localStorage.getItem('campusmi_complaints');
        if (savedComplaints) {
          const parsed = JSON.parse(savedComplaints);
          if (Array.isArray(parsed) && parsed.length > 0) setComplaints(parsed);
        }

        const savedIncidents = localStorage.getItem('campusmi_incidents');
        if (savedIncidents) {
          const parsed = JSON.parse(savedIncidents);
          if (Array.isArray(parsed) && parsed.length > 0) setIncidents(parsed);
        }

        const savedRole = localStorage.getItem('campusmi_user_role');
        if (savedRole) {
          const matched = INITIAL_USERS.find(u => u.role === savedRole);
          if (matched && matched.role !== 'admin') setCurrentUser(matched);
        }
      } catch {
        // Browser persistence is optional.
      }

      try {
        const hasAdminSession = document.cookie.split('; ').some((cookie) => cookie.startsWith('campusmi_admin_session_hint='));
        const response = hasAdminSession ? await fetch('/api/state') : null;
        const payload = response ? await response.json() : null;
        const sharedState = payload?.state;

        if (!cancelled && response?.ok && sharedState) {
          if (Array.isArray(sharedState.complaints)) setComplaints(sharedState.complaints);
          if (Array.isArray(sharedState.incidents)) setIncidents(sharedState.incidents);
          if (Array.isArray(sharedState.assets)) setAssets(sharedState.assets);
          if (Array.isArray(sharedState.optimizationItems)) setOptimizationItems(sharedState.optimizationItems);
          if (sharedState.constraints) setConstraints(sharedState.constraints);
          if (sharedState.triageMode === 'AI_PRIORITY' || sharedState.triageMode === 'FCFS') {
            setTriageMode(sharedState.triageMode);
          }
        }
      } catch {
        // The app remains usable when the shared database is temporarily unavailable.
      } finally {
        if (!cancelled) setIsHydrated(true);
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save complaints to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem('campusmi_complaints', JSON.stringify(complaints));
    } catch {}
  }, [complaints, isHydrated]);

  // Save incidents to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem('campusmi_incidents', JSON.stringify(incidents));
    } catch {}
  }, [incidents, isHydrated]);

  // Persist the shared operational state to Postgres. Browser storage remains a local fallback.
  useEffect(() => {
    if (!isHydrated) return;

    const controller = new AbortController();
    const state = {
      complaints,
      incidents,
      assets,
      optimizationItems,
      constraints,
      triageMode,
    };

    if (!document.cookie.split('; ').some((cookie) => cookie.startsWith('campusmi_admin_session_hint='))) return;

    void fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
      signal: controller.signal,
    }).catch(() => {
      // The local browser copy is retained if the database request cannot complete.
    });

    return () => controller.abort();
  }, [assets, complaints, constraints, incidents, isHydrated, optimizationItems, triageMode]);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setCurrentUserRole = (role: UserRole) => {
    if (role === 'admin') {
      window.location.assign('/admin');
      return;
    }
    const matched = INITIAL_USERS.find((u) => u.role === role) || {
      user_id: `usr-${role}-custom`,
      name: `${role.toUpperCase()} User`,
      role,
      email: `${role}@thapar.edu`,
      department: 'Campus User'
    };
    setCurrentUser(matched);
    try {
      localStorage.setItem('campusmi_user_role', role);
    } catch {}
    addToast({
      type: 'info',
      title: 'Active Persona Switched',
      message: `Operating as ${matched.name} (${matched.role.toUpperCase()})`
    });
  };

  const submitComplaint = (data: {
    description: string;
    location_id: string;
    location_type?: any;
    room_or_area?: string;
    image_url?: string;
    ai_title?: string;
  }) => {
    // 1. Run AI Structure parser (location, priority, category)
    const parsed = parseComplaintText(
      data.description, 
      data.location_id, 
      data.room_or_area, 
      complaints
    );

    // Use the AI-classified title if provided, otherwise use keyword-matched problem_type.
    const finalProblemType = data.ai_title || parsed.problem_type;

    const newReportId = `R${Math.floor(10000 + Math.random() * 90000)}`;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    let linkedIncidentId: string | undefined = undefined;
    let isDup = false;

    if (parsed.probable_duplicates.length > 0) {
      // Find matching incident
      const matchComp = complaints.find(c => c.report_id === parsed.probable_duplicates[0].report_id);
      if (matchComp && matchComp.incident_id) {
        linkedIncidentId = matchComp.incident_id;
        isDup = true;
      }
    }

    // If no existing incident, create new one
    if (!linkedIncidentId) {
      const catCode = parsed.category.replace(/[^A-Za-z0-9]/g, '').substring(0, 3).toUpperCase() || 'GEN';
      linkedIncidentId = `INC-${catCode}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const newInc: Incident = {
        incident_id: linkedIncidentId,
        title: `${finalProblemType} - ${parsed.location_id} ${parsed.room_or_area || ''}`,
        category: parsed.category,
        problem_type: finalProblemType,
        location_id: parsed.location_id,
        location_type: parsed.location_type,
        room_or_area: parsed.room_or_area,
        priority: parsed.priority,
        priority_code: parsed.priority_code,
        priority_reason: parsed.explanation.reason,
        status: 'OPEN',
        created_at: nowStr,
        updated_at: nowStr,
        complaint_ids: [newReportId],
        complaints_count: 1,
        affected_people_total: parsed.explanation.affected_people,
        predicted_recurrence_risk: Math.floor(40 + Math.random() * 50),
        historical_failure_count: 1,
        is_clustered: false
      };
      setIncidents(prev => [newInc, ...prev]);
    } else {
      // Append to existing incident
      setIncidents(prev => prev.map(inc => {
        if (inc.incident_id === linkedIncidentId) {
          return {
            ...inc,
            complaint_ids: [...inc.complaint_ids, newReportId],
            complaints_count: inc.complaints_count + 1,
            is_clustered: true,
            updated_at: nowStr
          };
        }
        return inc;
      }));
    }

    const newComplaint: Complaint = {
      report_id: newReportId,
      incident_id: linkedIncidentId,
      category: parsed.category,
      problem_type: finalProblemType,
      description: data.description,
      location_id: parsed.location_id,
      location_type: parsed.location_type,
      room_or_area: parsed.room_or_area,
      asset_context: finalProblemType.toUpperCase().replace(/\s+/g, '-'),
      base_severity: parsed.explanation.base_severity,
      urgency: parsed.explanation.urgency,
      affected_people: parsed.explanation.affected_people,
      recurrence_count: parsed.explanation.recurrence_count,
      asset_criticality: parsed.explanation.asset_criticality,
      ground_truth_priority: parsed.priority,
      priority_reason: parsed.explanation.reason,
      reported_by: (currentUser.role === 'student' ? 'Student' : currentUser.role === 'technician' ? 'Technician' : 'Admin') as any,
      reported_at: nowStr,
      status: 'REGISTERED',
      image_url: data.image_url,
      duplicate_confidence: isDup ? parsed.probable_duplicates[0]?.similarity : undefined,
      is_duplicate_of: isDup ? parsed.probable_duplicates[0]?.report_id : undefined
    };

    setComplaints(prev => [newComplaint, ...prev]);

    addToast({
      type: 'success',
      title: 'Complaint Registered',
      message: `Ticket ${newReportId} created. AI classified as ${parsed.category} (${parsed.priority_code})`
    });

    return newComplaint;
  };

  const updateComplaint = (
    report_id: string,
    updates: {
      problem_type?: string;
      description?: string;
      location_id?: string;
      room_or_area?: string;
    }
  ) => {
    setComplaints(prev => prev.map(comp => {
      if (comp.report_id === report_id) {
        return {
          ...comp,
          ...(updates.problem_type ? { problem_type: updates.problem_type } : {}),
          ...(updates.description ? { description: updates.description } : {}),
          ...(updates.location_id ? { location_id: updates.location_id } : {}),
          ...(updates.room_or_area !== undefined ? { room_or_area: updates.room_or_area } : {}),
        };
      }
      return comp;
    }));

    // If there is an associated incident, update its title/details too
    const targetComp = complaints.find(c => c.report_id === report_id);
    if (targetComp && targetComp.incident_id) {
      setIncidents(prev => prev.map(inc => {
        if (inc.incident_id === targetComp.incident_id) {
          const newProblemType = updates.problem_type || inc.problem_type;
          const newLoc = updates.location_id || inc.location_id;
          const newRoom = updates.room_or_area !== undefined ? updates.room_or_area : inc.room_or_area;
          return {
            ...inc,
            problem_type: newProblemType,
            location_id: newLoc,
            room_or_area: newRoom,
            title: `${newProblemType} - ${newLoc} ${newRoom || ''}`,
            updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
          };
        }
        return inc;
      }));
    }

    addToast({
      type: 'success',
      title: 'Complaint Updated',
      message: `Ticket #${report_id} has been modified successfully.`
    });
  };

  const deleteComplaint = (report_id: string) => {
    const targetComp = complaints.find(c => c.report_id === report_id);
    setComplaints(prev => prev.filter(c => c.report_id !== report_id));

    if (targetComp && targetComp.incident_id) {
      setIncidents(prev => prev.map(inc => {
        if (inc.incident_id === targetComp.incident_id) {
          const remainingIds = inc.complaint_ids.filter(id => id !== report_id);
          return {
            ...inc,
            complaint_ids: remainingIds,
            complaints_count: Math.max(0, inc.complaints_count - 1),
            updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
          };
        }
        return inc;
      }).filter(inc => inc.complaint_ids.length > 0)); // prune empty incidents
    }

    addToast({
      type: 'success',
      title: 'Complaint Deleted',
      message: `Ticket #${report_id} was removed from the registry.`
    });
  };

  const assignTechnician = (incident_id: string, technician_id: string, technician_name: string) => {
    const woId = `WO-2026-${Math.floor(100 + Math.random() * 900)}`;
    setIncidents(prev => prev.map(inc => {
      if (inc.incident_id === incident_id) {
        return {
          ...inc,
          assigned_technician_id: technician_id,
          assigned_technician_name: technician_name,
          work_order_id: woId,
          status: 'IN_PROGRESS',
          updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
      }
      return inc;
    }));

    // Update linked complaints
    const targetInc = incidents.find(i => i.incident_id === incident_id);
    if (targetInc) {
      setComplaints(prev => prev.map(comp => {
        if (targetInc.complaint_ids.includes(comp.report_id)) {
          return { ...comp, status: 'ASSIGNED' };
        }
        return comp;
      }));
    }

    addToast({
      type: 'success',
      title: 'Work Order Generated & Assigned',
      message: `${woId} assigned to ${technician_name}`
    });
  };

  const updateIncidentStatus = (incident_id: string, status: Incident['status']) => {
    setIncidents(prev => prev.map(inc => {
      if (inc.incident_id === incident_id) {
        return {
          ...inc,
          status,
          updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
      }
      return inc;
    }));

    const compStatusMap: Record<Incident['status'], Complaint['status']> = {
      'OPEN': 'REVIEWED',
      'TRIAGED': 'REVIEWED',
      'IN_PROGRESS': 'IN_PROGRESS',
      'RESOLVED': 'COMPLETED'
    };

    const targetInc = incidents.find(i => i.incident_id === incident_id);
    if (targetInc) {
      setComplaints(prev => prev.map(comp => {
        if (targetInc.complaint_ids.includes(comp.report_id)) {
          return { ...comp, status: compStatusMap[status] };
        }
        return comp;
      }));
    }

    addToast({
      type: 'info',
      title: 'Incident Status Updated',
      message: `${incident_id} is now ${status}`
    });
  };

  const updateIncidentPriority = (incident_id: string, priority: PriorityLevel, reason: string) => {
    const priorityCode = `P${priority}` as PriorityCode;
    setIncidents(prev => prev.map(inc => {
      if (inc.incident_id === incident_id) {
        return {
          ...inc,
          priority,
          priority_code: priorityCode,
          priority_reason: `[Staff Override] ${reason}`,
          updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
      }
      return inc;
    }));

    addToast({
      type: 'warning',
      title: 'Priority Overridden',
      message: `${incident_id} set to ${priorityCode} by ${currentUser.name}`
    });
  };

  const mergeAsDuplicate = (childIncidentId: string, parentIncidentId: string) => {
    const child = incidents.find(i => i.incident_id === childIncidentId);
    if (!child) return;

    setIncidents(prev => {
      const remaining = prev.filter(i => i.incident_id !== childIncidentId);
      return remaining.map(i => {
        if (i.incident_id === parentIncidentId) {
          return {
            ...i,
            complaint_ids: [...new Set([...i.complaint_ids, ...child.complaint_ids])],
            complaints_count: i.complaints_count + child.complaints_count,
            is_clustered: true,
            affected_people_total: i.affected_people_total + child.affected_people_total
          };
        }
        return i;
      });
    });

    setComplaints(prev => prev.map(c => {
      if (child.complaint_ids.includes(c.report_id)) {
        return { ...c, incident_id: parentIncidentId, is_duplicate_of: parentIncidentId };
      }
      return c;
    }));

    addToast({
      type: 'success',
      title: 'Incidents Merged',
      message: `Grouped ${childIncidentId} into ${parentIncidentId}`
    });
  };

  const triggerAssetInspection = (asset_id: string, notes: string) => {
    const targetAsset = assets.find(a => a.asset_id === asset_id);
    const newIncId = `INC-PRED-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const predInc: Incident = {
      incident_id: newIncId,
      title: `[Predictive Alert] Inspection for ${targetAsset?.component_name || asset_id}`,
      category: (targetAsset?.system_id.includes('HVAC') ? 'HVAC/AC' : targetAsset?.system_id.includes('Elevator') ? 'General Facilities' : 'Electricity') as any,
      problem_type: 'Preventive Component Overhaul',
      location_id: targetAsset?.building_id || 'Campus Area',
      location_type: targetAsset?.location_type || 'Hostel',
      asset_id: asset_id,
      priority: 4,
      priority_code: 'P4',
      priority_reason: `Triggered by AI predictive model (${targetAsset?.risk_probability || 80}% failure risk probability). ${notes}`,
      status: 'TRIAGED',
      created_at: nowStr,
      updated_at: nowStr,
      complaint_ids: [],
      complaints_count: 0,
      affected_people_total: 100,
      predicted_recurrence_risk: targetAsset?.risk_probability,
      is_clustered: false
    };

    setIncidents(prev => [predInc, ...prev]);

    addToast({
      type: 'success',
      title: 'Predictive Inspection Triggered',
      message: `Dispatched preventive work order ticket ${newIncId} for ${targetAsset?.component_name}`
    });
  };

  const updateOptimizationConstraints = (newConstraints: Partial<OptimizationConstraints>) => {
    setConstraints(prev => ({ ...prev, ...newConstraints }));
  };

  const toggleOptimizationPlanItem = (itemId: string) => {
    setOptimizationItems(prev => prev.map(item => {
      if (item.id === itemId) {
        return { ...item, selected_for_plan: !item.selected_for_plan };
      }
      return item;
    }));
  };

  const generateOptimizationPlan = () => {
    // Greedy knapsack based on budget and hours
    let runningBudget = 0;
    let runningHours = 0;

    const sorted = [...optimizationItems].sort((a, b) => b.roi_ratio - a.roi_ratio);
    const updated = sorted.map(item => {
      if (runningBudget + item.estimated_cost <= constraints.total_budget && 
          runningHours + item.required_hours <= constraints.available_labor_hours) {
        runningBudget += item.estimated_cost;
        runningHours += item.required_hours;
        return { ...item, selected_for_plan: true };
      } else {
        return { ...item, selected_for_plan: false };
      }
    });

    setOptimizationItems(updated);
    addToast({
      type: 'success',
      title: 'Optimization Plan Generated',
      message: `Allocated ₹${runningBudget.toLocaleString()} across ${updated.filter(u => u.selected_for_plan).length} high-ROI interventions.`
    });
  };

  const getTriageComparison = (): TriageComparisonItem[] => {
    // FCFS sorts strictly by reported_at ASC
    const fcfsList = [...incidents].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    // AI Priority sorts by priority DESC, then affected_people DESC, then created_at ASC
    const aiList = [...incidents].sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (b.affected_people_total !== a.affected_people_total) return b.affected_people_total - a.affected_people_total;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });

    return aiList.map((inc, aiIndex) => {
      const fcfsIndex = fcfsList.findIndex(item => item.incident_id === inc.incident_id);
      const rank_delta = fcfsIndex - aiIndex; // positive if AI prioritized earlier than FCFS
      return {
        id: inc.incident_id,
        title: inc.title,
        category: inc.category,
        location: `${inc.location_id} ${inc.room_or_area || ''}`,
        reported_at: inc.created_at,
        fcfs_rank: fcfsIndex + 1,
        ai_priority_rank: aiIndex + 1,
        priority_level: inc.priority,
        priority_code: inc.priority_code,
        rank_delta,
        boost_reason: inc.priority >= 5 
          ? "Critical safety or structural hazard boosted above older routine tickets"
          : inc.priority === 4 
          ? "High disruption & population impact boosted"
          : "Standard routine queue position",
        is_safety_critical: inc.priority >= 5
      };
    });
  };

  const getKPIs = () => {
    const openComplaints = complaints.filter(c => c.status !== 'COMPLETED').length;
    const openIncidents = incidents.filter(i => i.status !== 'RESOLVED').length;
    const p5CriticalCount = incidents.filter(i => i.priority === 5 && i.status !== 'RESOLVED').length;
    const p4HighCount = incidents.filter(i => i.priority === 4 && i.status !== 'RESOLVED').length;
    const duplicatesDetectedCount = complaints.filter(c => c.is_duplicate_of).length;
    const costAvoidanceEstimated = optimizationItems
      .filter(i => i.selected_for_plan)
      .reduce((sum, item) => sum + item.expected_cost_avoidance, 0);

    return {
      openComplaints,
      openIncidents,
      p5CriticalCount,
      p4HighCount,
      avgResolutionTimeHours: 3.4,
      duplicatesDetectedCount,
      costAvoidanceEstimated
    };
  };

  return (
    <AppContext.Provider value={{
      currentUser,
      setCurrentUserRole,
      complaints,
      incidents,
      assets,
      optimizationItems,
      constraints,
      triageMode,
      setTriageMode,
      toasts,
      addToast,
      removeToast,
      submitComplaint,
      updateComplaint,
      deleteComplaint,
      assignTechnician,
      updateIncidentStatus,
      updateIncidentPriority,
      mergeAsDuplicate,
      triggerAssetInspection,
      updateOptimizationConstraints,
      toggleOptimizationPlanItem,
      generateOptimizationPlan,
      getTriageComparison,
      getKPIs
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
