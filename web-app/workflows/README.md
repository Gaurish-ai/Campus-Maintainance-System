# CampusMI - n8n Workflow Automations

This directory contains production-ready **n8n automation workflows** for the **Campus Maintenance Intelligence (CampusMI)** platform.

---

## Workflows Included

1. **[`campusmi-ai-triage-emergency-alert.n8n.json`](./campusmi-ai-triage-emergency-alert.n8n.json)** (Primary)
   - **Trigger:** Webhook (`POST /webhook/campusmi/complaints/intake`)
   - **AI Engine:** Local **Ollama Qwen 2.5:0.5b** (`http://127.0.0.1:11434/api/chat`)
   - **Triage & Scoring:** Calculates CampusMI Dynamic Priority Score (P1 to P5) and SLA Response Target
   - **Emergency Alerting:** Automatically detects safety hazards or high disruption (P4 / P5) and triggers instant dispatch notifications (Telegram / Discord / Slack / Email Webhook)
   - **Resilience:** Fallback parsing engine ensures complaints are triaged accurately even if Ollama is temporarily offline.

2. **[`campus-maintenance-intake.n8n.json`](./campus-maintenance-intake.n8n.json)** (Starter)
   - Lightweight, standalone intake validator.

---

## Workflow Architecture (AI Triage & Emergency Alert)

```mermaid
flowchart LR
    A[Student / User Report] -->|POST Webhook| B[Validate Input Payload]
    B -->|Valid?| C{Is Request Valid?}
    C -->|No| D[Return 400 Bad Request]
    C -->|Yes| E[Ollama Qwen 2.5 Inference]
    E --> F[Parse & Calculate Priority Score]
    F --> G{P4 / P5 or Safety Hazard?}
    G -->|Yes: Emergency| H[Format Emergency Dispatch Alert]
    H --> I[Send Emergency Webhook / Notification]
    I --> J[Return 200 OK + Ticket Details]
    G -->|No: Routine P1-P3| J
```

---

## How to Import into n8n

### Option A: Via n8n Web UI
1. Open your n8n instance (e.g., `http://localhost:5678`).
2. Go to **Workflows** in the sidebar.
3. Click the **`...` (Options)** menu at the top right $\rightarrow$ **Import from File**.
4. Select `workflows/campusmi-ai-triage-emergency-alert.n8n.json`.
5. Click **Save** and toggle the workflow to **Active**.

### Option B: Via Copy & Paste
1. Open `workflows/campusmi-ai-triage-emergency-alert.n8n.json` in any text editor.
2. Select all and copy the JSON text.
3. Open a blank workflow canvas in n8n and press `Ctrl + V` (`Cmd + V` on Mac).

---

## Testing the Workflow

### Webhook URL
- **Test Mode:** `http://localhost:5678/webhook-test/campusmi/complaints/intake`
- **Production Mode:** `http://localhost:5678/webhook/campusmi/complaints/intake`

### Sample cURL Request (P5 Safety Emergency)
```bash
curl -X POST "http://localhost:5678/webhook-test/campusmi/complaints/intake" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Electrical sparks and burning smell from switchboard in Hostel H room 215",
    "location_id": "Hostel H",
    "location_type": "Hostel",
    "room_or_area": "Room 215",
    "reported_by": "Student",
    "student_email": "student@thapar.edu"
  }'
```

### Sample Response (JSON)
```json
{
  "ok": true,
  "message": "Complaint successfully received, triaged, and registered.",
  "ticket": {
    "report_id": "R49210",
    "incident_id": "INC-ELE-8A1C",
    "title": "Electrical Sparks Hazard",
    "category": "Electricity",
    "priority": 5,
    "priority_code": "P5",
    "sla_target": "< 30 Minutes (Immediate Emergency Dispatch)",
    "is_safety_critical": true,
    "emergency_dispatched": true,
    "location": "Hostel H Room 215",
    "reason": "Critical safety risk (electrical/fire/structural hazard); prioritized for immediate field response.",
    "triage_source": "Ollama Qwen 2.5:0.5b",
    "created_at": "2026-11-16T06:50:00.000Z"
  }
}
```

---

## Customizing Notification Channels

In the **Send Emergency Dispatch Webhook** node, you can swap the endpoint for your preferred communication channel:

- **Telegram:** Replace with the Telegram node (`Telegram -> Send Message`) using your Bot Token and Admin Chat ID.
- **Discord:** Paste your Discord channel webhook URL into the HTTP Request node (`POST https://discord.com/api/webhooks/...`).
- **Slack:** Use the Slack node or Incoming Webhook URL.
- **CampusMI Backend:** Forward directly into your database or custom API endpoint.
