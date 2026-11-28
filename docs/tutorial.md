# CampusMI user tutorial

Open the [deployed application](https://campus-maintenance-intelligence.vercel.app). Use demonstration data rather than private resident details or genuine emergency reports. The role selector changes the interface; it is not secure authentication. P5 is highest and P1 lowest.

## 1. Report a problem

Select Student/Resident or the appropriate reporting role. Choose **Report Problem** (`/report`) or **AI Chatbot (Gemini)** (`/chat`). Enter the issue, building and room explicitly, e.g. `Water is leaking from a tap in Hostel T Room 999`. If the chatbot requests clarification, repeat the issue and location together to avoid losing context. Note the ticket ID and verify the registry. The hosted chatbot example below confirms a P3 Plumbing ticket; the response is not itself proof of persistent storage.

![Hosted Gemini chatbot conversation](images/chat.png)

## 2. Find and inspect a ticket

Open **All Complaints** (`/complaints`). Enter the exact ticket ID in the search box. In our browser test, `R86466` returned one matching clustered complaint. Click Inspect to view the record, priority, location and status timeline. Controls vary by role. Use edit/delete/resolve only on appropriate demo records.

![Search by ticket ID](images/search.png)

![Complaint details and status timeline](images/complaint.png)

## 3. Inspect duplicate reports and priority

Choose **Incidents** (`/incidents`). Reports concerning the same location and issue can be grouped into a single incident. Two differently worded tap-leak reports in Hostel T Room 999 were grouped under `INC-PLU-I55E` in our test. Administrators can inspect the cluster and use available assignment and priority controls. Field technicians can open work orders and use completion controls when a demo task is resolved.

![Two reports grouped in one incident](images/grouping.png)

Choose **Priority Queue** (`/priority`) to view contextual ranking rather than simple first-come-first-served (FCFS/FIFO) order. Check priority explanations; automated scores are decision support, not a replacement for human judgement.

![Priority queue](images/priority.png)

## 4. Review the administrator dashboard

Open **Admin Dashboard** (`/dashboard`) to inspect the current complaints, incidents and priority queue. Counts change as local demo records are added or modified. The displayed time-saving labels are demonstration values, not measured performance.

![Administrator dashboard](images/dashboard.png)

## 5. Explore predictive health and resource optimization

Open **Predictive Health** (`/predictions`) for demonstration asset risk values, repair history and inspection recommendations. Risks are simulated, not validated failure probabilities.

![Predictive Health](images/prediction.png)

Open **Optimizer** (`/optimization`). Set a budget and labour hours, then click **Generate Plan** (or Apply & Re-Calculate for changed constraints). At the default INR 75,000 budget and 240-hour limit, our browser check selected all six mock items, allocating INR 66,500. The estimated cost avoidance of INR 607,000 uses predefined mock recommendation values. The technician-count slider is displayed but not enforced by the selection loop; the greedy procedure is not guaranteed globally optimal.

![Generated optimization plan](images/optimizer.png)

## 6. Review analytics

Open **Analytics** (`/analytics`) to inspect category distribution, location hotspots and the simulated FCFS comparison. Low-priority P1/P2 tickets wait longer in this simulated prioritization, illustrating the trade-off for urgent tickets. Hard-coded speed and coverage labels and mock cost avoidance are not measured campus outcomes.

![Analytics charts](images/analytics.png)

## 7. Troubleshooting and local setup

Records are saved in browser `localStorage`, not a shared server database. Reload the same browser to retain its records; clearing site data can remove them. Different browsers need not show the same data. If the chatbot is unavailable, use the report form and verify the registry. For real emergencies contact campus safety or maintenance directly.

For local installation and Gemini configuration, see the [installation guide](installation.md). For developers, see the [API reference](api-reference.md).
