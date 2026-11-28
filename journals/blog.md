# From informal complaints to structured maintenance tickets: building CampusMI

Campus maintenance is an information problem as much as a repair problem. A report such as “WiFi is slow” tells a technician very little about where to go. CampusMI explores a five-stage pipeline: Structure, Cluster, Prioritize, Predict and Optimize.

## Turning conversation into a record

POST /api/classify accepts a message string. The Gemini prompt asks for title, category, location, room, is_complete, missing_info and clarification_question. The handler uses temperature 0.1, 300 maximum tokens and a 20-second timeout. It extracts a JSON object and checks title and category. When inference or parsing fails, keyword rules and regular expressions identify categories, hostels, blocks, lecture theatres, rooms and areas. The fallback allows some named locations without a separately detected room.

The chat page detects report-related keywords and combines the current message with up to two recent user messages. An explicit incomplete response stops registration and asks for clarification. Otherwise it calls parseComplaintText and submitComplaint, then passes ticket information to POST /api/chat. The classification category is not directly passed into submitComplaint; the store derives the stored category from local parsing and uses the Gemini title when supplied. If classification is unavailable the local parsing path is used; it can default to Campus Facility without a room. The store reparses the latest user text rather than the combined history, which can lose category context on clarification turns.

GET /api/chat reports configuration status, provider and model. POST /api/chat accepts message, history, optional systemPrompt and triageContext, limits history to six entries and requests a reply at temperature 0.35 with 700 maximum tokens. It supplies fallback guidance if Gemini fails. GEMINI_API_KEY is configured server-side; the documented default model is gemini-flash-lite-latest.

## Moving beyond intake

The complaint registry supports searching descriptions, ticket IDs and rooms. Detail pages expose priority and status, an incident relationship, technician assignment, priority override with a reason, and completion controls depending on the selected role. The priority page presents a queue, and incident pages display grouped complaints. The store and simulator establish the algorithms described below.

The prediction page shows component risk probability, maintenance history and mean-time-between-failures tracking. The optimization page explicitly describes itself as a simulator, with budget, labour-hour and technician constraints and a generated plan. Analytics presents category distribution, campus location hotspots and first-come-first-served (FCFS, also labelled FIFO in the interface) versus AI priority ordering. These interfaces demonstrate proposed capabilities; no trained model, validated solver or measured performance improvement is established. Role-based interface restrictions should not be confused with server-enforced authentication.

## Core implementation

The source in `src/lib/ai-simulator.ts` implements deterministic keyword matching, not a trained classifier. Category keywords longer than four characters contribute two points; shorter matches contribute one. The highest-scoring category wins, with General Facilities as default. Problem titles are matched against a predefined vocabulary. Regular expressions identify hostels, blocks, lecture theatres and rooms, while named facilities have explicit rules. An unmatched location becomes Campus Facility. The store uses the Gemini title if provided but derives the stored category, priority and incident relationship from the local parser.

### Priority calculation

The score is S = 0.35s + 0.30u + 0.20c + 0.15 min(n,100)/100, where s is severity, u urgency, c asset criticality and n estimated affected people. Severity and urgency default to 3; criticality defaults to 3. Estimated population is 120 for lecture theatres, 60 for Computer Science and Engineering Department (CSED) and 4 otherwise. Safety-critical conditions override the score to P5. Otherwise thresholds are 4.3 for P5, 3.4 for P4, 2.5 for P3, and 1.8 for P2; lower scores become P1. P5 is highest, reversing the common P1-highest convention. The default population of four may understate hostel-wide or block-wide faults. Recurrence is stored but does not enter this formula. The population term has a maximum contribution of 0.15, so the score is not a normalized five-point weighted average.

### Duplicate detection and incident lifecycle

Similarity adds 0.45 for equal location, 0.30 for equal nonempty room, 0.15 for equal category and 0.10 for equal problem type. Scores of at least 0.65 are flagged. The store links to the first candidate's incident when available, otherwise creates a new OPEN incident; the new complaint is REGISTERED. This is field matching, not semantic embedding or FAISS clustering. The first candidate is not necessarily the highest-scoring one. Assignment, status updates, priority overrides and incident merging are implemented in the React store. Complaints, incidents and selected role persist through localStorage; this is not server-enforced access control.

### Prediction and resource allocation

The asset risk probabilities and repair histories come from predefined mock data. New incidents receive a random integer recurrence risk from 40 to 89 percent. The inspection action creates a P4 TRIAGED incident using the selected asset risk. These are simulation outputs rather than trained-model predictions. The optimizer sorts recommendations by descending predefined return on investment (ROI) ratio and greedily selects items if cumulative estimated cost and required hours fit the budget and labour-hour limits. The technician-count and safety-coverage settings are not enforced by the selection loop. This heuristic does not guarantee a globally optimal plan. The FCFS comparison sorts by creation time; the priority comparison sorts by descending priority, descending affected population, then ascending creation time. Rank changes are simulated ordering differences, not measured service outcomes.

## An additional automation path

The workflows directory contains a starter n8n intake validator and an AI triage / emergency alert workflow. The accompanying README describes a webhook, local Ollama Qwen 2.5:0.5b inference, P1-P5 scoring, fallback processing and a notification webhook for P4/P5 or safety hazards. These are separate workflow definitions, not proof of an active production integration with the Vercel application. Deployment, credentials, notification delivery and emergency response require independent verification.

## Lessons from the prototype

A low-temperature JSON response makes extraction easier to consume, but it does not guarantee semantic correctness. Rule-based fallback improves availability while introducing brittle keyword matches. Keeping classification separate from final ticket creation also makes it important to check whether the stored fields match the model output. The application illustrates why human review matters in maintenance triage.

## Testing and reproducibility

On 28 November 2026 we installed dependencies and built a fresh GitHub clone on an Apple Silicon Mac (Node.js v22.23.5, npm 10.9.9, Next.js 14.2.35). `npm ci` installed 144 packages in 48 s; `npm run build` passed compilation, lint and type checks and generated 15/15 scheduled static pages. The production server reported readiness in 111 ms. This is startup time, not measured request latency. Four dependency vulnerabilities were reported (one moderate, two high, one critical); a follow-up audit requires registry access.

The six fixed parser and duplicate examples returned identical outputs across two runs; U1, U2 and U4 were partial and U3, U5 and U6 passed their retrospective qualitative criteria. Repeatability is not accuracy. An isolated source harness also exercised grouping, ticket filtering and plan generation. Manual browser checks confirmed local complaint submission, persistence, navigation, incident grouping (R91542 and R86466 linked to INC-PLU-I55E), and ticket-ID filtering (R86466 returned one record). Generate Plan included all six mock interventions for INR 66,500 and 28 hours, against INR 75,000 and 240 hours; mock cost avoidance was INR 607,000. The preset had five items, INR 52,500 and 22 hours. The pump adds INR 14,000 and six hours.

The hosted Vercel chatbot displayed a Gemini Flash-Lite response confirming geyser ticket R40336 as Plumbing, P3; its persistence was not separately checked. The fresh-clone local machine did not have a Gemini API key, so live conversation was not verified there. The original development machine was reported to support local chat. Formal performance/load testing and structured user testing were not performed; no measured campus-wide gains are claimed.

## What we learned and what comes next

The first archive lacked `web-app/src/lib/`. The original `lib/` ignore pattern excluded nested library folders; the later `/lib/` pattern restricts that rule to the repository root. We verified this behavior with Git and obtained a fresh clone containing the required modules. The deterministic parser and production build are reproducible with fixed inputs and locked dependencies, while random incident risks and responses from the moving Gemini model alias are not.

The dashboard's “92% faster vs FIFO” and “100% Critical Coverage” labels are hard-coded demonstrations. Cost avoidance sums predefined recommendation values, not a trained predictive model. The simulated chart deliberately gives P1/P2 tickets longer waits to favour urgent issues. The fixed seasonal HVAC reason is not date-aware. The hosted chatbot exposes prompt-context wording and raw Markdown markers. Next steps include preserving clarification context, stronger validation, authenticated roles, shared storage, audit logs, reviewing dependency vulnerabilities and a representative evaluation dataset. The separate n8n workflows require deployment verification. AI-assisted development tools were used to build the prototype; our claims are based on source and recorded tests.

## References

[1] Original UCS503P project proposal, project-proposal/main.tex in supplied repository.

[2] CampusMI repository: https://github.com/Gaurish-ai/Campus-Maintainance-System

[3] Deployed application: https://campus-maintenance-intelligence.vercel.app

[4] Source snapshot: web-app/package.json, src/app/api/classify/route.ts, src/app/api/chat/route.ts, src/app/chat/page.tsx, src/app/complaints/[id]/page.tsx, src/app/predictions/page.tsx, src/app/optimization/page.tsx, src/app/analytics/page.tsx and workflows/README.md. Additional recovered sources: src/lib/ai-simulator.ts, src/lib/store.tsx, src/lib/gemini.ts, src/lib/types.ts and src/lib/mock-data/benchmark-data.ts.

[5] Supplied Pixelstack project description, 1130163003-pixelstack.filled.md. Evidence includes the later repository snapshot, recorded clean build, source-level checks and manual browser checks described above.
