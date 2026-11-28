import { MaintenanceCategory, PriorityLevel, PriorityCode, PriorityExplanation, LocationType, Complaint } from './types';
import { PROBLEM_VOCABULARY } from './mock-data/benchmark-data';

interface ParsedStructure {
  category: MaintenanceCategory;
  problem_type: string;
  location_id: string;
  location_type: LocationType;
  room_or_area?: string;
  priority: PriorityLevel;
  priority_code: PriorityCode;
  explanation: PriorityExplanation;
  probable_duplicates: {
    report_id: string;
    description: string;
    similarity: number;
  }[];
}

const CATEGORY_KEYWORDS: Record<MaintenanceCategory, string[]> = {
  'Electricity': ['power', 'electricity', 'spark', 'sparks', 'light', 'fan', 'regulator', 'socket', 'switch', 'mcb', 'fuse', 'short circuit', 'burning smell', 'panel', 'generator', 'geyser electric', 'wire'],
  'Plumbing': ['water', 'tap', 'leak', 'leakage', 'basin', 'sink', 'shower', 'drain', 'flood', 'flooding', 'flush', 'wc', 'toilet', 'sewer', 'pipe', 'geyser', 'faucet', 'jet spray', 'tank', 'urinal', 'seepage'],
  'HVAC/AC': ['ac', 'air conditioner', 'cooling', 'cool', 'hvac', 'compressor', 'gas', 'refrigerant', 'blower', 'thermostat', 'filter', 'airflow', 'ventilation'],
  'Masonry': ['tile', 'tiles', 'wall crack', 'crack', 'plaster', 'cement', 'floor', 'mason', 'scatting', 'broken cover', 'staircase edge'],
  'Carpentry': ['door', 'lock', 'handle', 'hinge', 'window', 'drawer', 'desk', 'table', 'chair', 'cupboard', 'bed', 'wooden', 'latch'],
  'Housekeeping': ['garbage', 'trash', 'dustbin', 'clean', 'cleaning', 'dirty', 'sweep', 'spill', 'glass', 'pest', 'insect', 'washroom dirty', 'stairs dirty'],
  'Paint': ['paint', 'painting', 'painter', 'peeling', 'putty', 'damp wall', 'whitewash'],
  'Fire System': ['fire', 'extinguisher', 'smoke', 'detector', 'alarm', 'hose', 'fire exit'],
  'Welder': ['welder', 'welding', 'metal', 'railing', 'gate', 'iron', 'balustrade'],
  'General Facilities': ['lift', 'elevator', 'water cooler', 'ro system', 'ro water', 'notice board', 'plate', 'handrail', 'common area'],
  'IT/Network': ['wifi', 'wi-fi', 'internet', 'network', 'broadband', 'lan', 'router', 'connectivity', 'slow speed', 'low speed', 'no internet', 'disconnected', 'hotspot', 'bandwidth', 'signal', 'connection', 'ping', 'latency', 'ethernet']
};

export function parseComplaintText(
  text: string,
  selectedLocation?: string,
  selectedRoom?: string,
  existingComplaints: Complaint[] = []
): ParsedStructure {
  const lower = text.toLowerCase();

  // 1. Detect Category
  let detectedCategory: MaintenanceCategory = 'General Facilities';
  let maxMatches = 0;

  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS) as [MaintenanceCategory, string[]][]) {
    let matches = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        matches += (kw.length > 4 ? 2 : 1);
      }
    }
    if (matches > maxMatches) {
      maxMatches = matches;
      detectedCategory = cat;
    }
  }

  // 2. Detect Problem Type from vocabulary
  let detectedProblem = "General Maintenance Request";
  let maxProbMatches = 0;
  for (const item of PROBLEM_VOCABULARY) {
    if (item.category === detectedCategory) {
      const probLower = item.problem.toLowerCase();
      let matchScore = 0;
      const words = probLower.split(' ');
      for (const w of words) {
        if (w.length > 2 && lower.includes(w)) {
          matchScore += 1;
        }
      }
      if (matchScore > maxProbMatches) {
        maxProbMatches = matchScore;
        detectedProblem = item.problem;
      }
    }
  }

  if (detectedProblem === "General Maintenance Request") {
    // Fallbacks
    if (detectedCategory === 'HVAC/AC') detectedProblem = "AC not cooling";
    else if (detectedCategory === 'Electricity') detectedProblem = "Electric fault in room / cluster";
    else if (detectedCategory === 'Plumbing') detectedProblem = "Tap leakage";
    else if (detectedCategory === 'Housekeeping') detectedProblem = "Room needs to be cleaned";
    else if (detectedCategory === 'Fire System') detectedProblem = "Fire system issue";
    else if (detectedCategory === 'IT/Network') {
      if (lower.includes('slow') || lower.includes('low speed') || lower.includes('speed')) detectedProblem = "WiFi slow speed";
      else if (lower.includes('no internet') || lower.includes('not working') || lower.includes('disconnected')) detectedProblem = "Internet not working";
      else detectedProblem = "WiFi / Network issue";
    }
  }

  // 3. Detect Location from text if not provided
  let locId = selectedLocation || "";
  let locType: LocationType = "Hostel";
  let roomArea = selectedRoom || "";

  // Check Hostels ("Hostel A" or "A hostel")
  const hostelMatch = lower.match(/hostel\s+([a-t])\b/i) || lower.match(/\b([a-t])\s+hostel\b/i);
  if (hostelMatch) {
    locId = `Hostel ${hostelMatch[1].toUpperCase()}`;
    locType = "Hostel";
  }
  // Check Blocks ("Block B" or "B block")
  const blockMatch = lower.match(/block\s+([a-g])\b/i) || lower.match(/\b([a-g])\s+block\b/i);
  if (blockMatch) {
    locId = `Block ${blockMatch[1].toUpperCase()}`;
    locType = "Block";
  }
  // Check LT
  const ltMatch = lower.match(/lt-?([1-3][0-9]{2})/i);
  if (ltMatch) {
    locId = `LT-${ltMatch[1]}`;
    locType = "Lecture Theatre";
  }
  // Check CSED
  if (lower.includes('csed') || lower.includes('server room') || lower.includes('lab')) {
    locId = lower.includes('server') ? "CSED-Server-Room" : "CSED-Lab-1";
    locType = "CSED";
  }
  // Check Library
  if (lower.includes('library')) {
    locId = lower.includes('reading') ? "Library-Reading-Hall" : "Library-Ground";
    locType = "Library";
  }

  // Check Room Number ("room 152", "rm 204", "no 12")
  const roomMatch = lower.match(/(?:room|rm|no\.?)\s*([0-9]{1,4})\b/i);
  if (roomMatch && !roomArea) {
    roomArea = `Room ${roomMatch[1]}`;
  } else if (!roomArea && (lower.includes('washroom') || lower.includes('bathroom'))) {
    roomArea = 'Washroom';
  }

  if (!locId) {
    locId = "Campus Facility";
  }

  // 4. Calculate Recommended Priority Score
  const isSparkOrFire = lower.includes('spark') || lower.includes('fire') || lower.includes('short circuit') || lower.includes('smoke') || lower.includes('emergency');
  const isFloodOrCutoff = lower.includes('flood') || lower.includes('stopped') || lower.includes('cutoff') || lower.includes('burst');
  const isEntrapment = lower.includes('lift') && (lower.includes('stuck') || lower.includes('trap'));

  let base_severity = 3;
  let urgency = 3;
  let affected_people = locType === 'Lecture Theatre' ? 120 : locType === 'CSED' ? 60 : 4;
  let recurrence_count = 1;
  let asset_criticality = 3;
  let reason = "Moderate operational impact";
  let is_safety_critical = false;

  if (isSparkOrFire || isEntrapment) {
    base_severity = 5;
    urgency = 5;
    asset_criticality = 5;
    is_safety_critical = true;
    reason = isSparkOrFire ? "Safety/major service interruption: fire hazard risk" : "Life safety: elevator entrapment risk";
  } else if (isFloodOrCutoff) {
    base_severity = 5;
    urgency = 5;
    asset_criticality = 4;
    is_safety_critical = true;
    reason = "Major sanitation & infrastructure service outage";
  } else if (detectedCategory === 'HVAC/AC') {
    base_severity = 4;
    urgency = 4;
    asset_criticality = 4;
    reason = "High operational disruption during warm academic term";
  } else if (detectedCategory === 'Paint' || detectedCategory === 'Housekeeping') {
    base_severity = lower.includes('glass') ? 5 : 2;
    urgency = lower.includes('glass') ? 5 : 2;
    reason = lower.includes('glass') ? "Safety: laceration and fall risk" : "Routine maintenance / cosmetic convenience";
  }

  // Calculate weighted priority score (1-5)
  const weightedScore = (base_severity * 0.35) + (urgency * 0.30) + (asset_criticality * 0.20) + (Math.min(affected_people, 100) / 100 * 0.15);
  let finalPriority: PriorityLevel = 3;
  if (is_safety_critical || weightedScore >= 4.3) finalPriority = 5;
  else if (weightedScore >= 3.4) finalPriority = 4;
  else if (weightedScore >= 2.5) finalPriority = 3;
  else if (weightedScore >= 1.8) finalPriority = 2;
  else finalPriority = 1;

  const priorityCode: PriorityCode = `P${finalPriority}` as PriorityCode;

  // 5. Duplicate Detection against existing complaints
  const probable_duplicates: ParsedStructure['probable_duplicates'] = [];
  for (const comp of existingComplaints) {
    let similarity = 0;
    if (comp.location_id.toLowerCase() === locId.toLowerCase()) similarity += 0.45;
    if (roomArea && comp.room_or_area && comp.room_or_area.toLowerCase() === roomArea.toLowerCase()) similarity += 0.30;
    if (comp.category === detectedCategory) similarity += 0.15;
    if (comp.problem_type === detectedProblem) similarity += 0.10;

    if (similarity >= 0.65) {
      probable_duplicates.push({
        report_id: comp.report_id,
        description: comp.description,
        similarity: Math.round(similarity * 100) / 100
      });
    }
  }

  return {
    category: detectedCategory,
    problem_type: detectedProblem,
    location_id: locId,
    location_type: locType,
    room_or_area: roomArea,
    priority: finalPriority,
    priority_code: priorityCode,
    explanation: {
      base_severity,
      urgency,
      affected_people,
      recurrence_count,
      asset_criticality,
      calculated_score: Math.round(weightedScore * 10) / 10,
      reason,
      is_safety_critical
    },
    probable_duplicates
  };
}
