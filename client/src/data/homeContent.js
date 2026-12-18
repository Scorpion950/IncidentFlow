export const CAPABILITY_HIGHLIGHTS = [
  {
    id: 'module-vs-cause',
    eyebrow: 'SEPARATE SIGNALS',
    title: 'Affected module vs. root cause',
    summary:
      'Reporters name the product area experiencing failure while developers tag the technical layer behind it.',
    tag: 'Structured intake',
    badge: 'Module ≠ Cause',
  },
  {
    id: 'role-visibility',
    eyebrow: 'BOUNDED ACCESS',
    title: 'Public updates, private notes',
    summary:
      'Reporters follow status changes and public replies. Internal diagnostics stay restricted to admins and the assigned developer.',
    tag: 'Visibility guard',
    badge: 'Public / Internal',
  },
  {
    id: 'advisor-ranking',
    eyebrow: 'WORKLOAD AWARE',
    title: 'Advisory specialist matching',
    summary:
      'Admins see active ticket counts and specialization matches as guidance before choosing who takes ownership.',
    tag: 'Admin decides',
    badge: 'Advisory only',
  },
  {
    id: 'safe-concurrency',
    eyebrow: 'AUDIT TRAIL',
    title: 'Versioned edits & timeline',
    summary:
      'Optimistic revision checks reject stale overwrites while every status transition appends to the activity history.',
    tag: 'Conflict safe',
    badge: 'Versioned',
  },
]

export const SLA_TARGETS = [
  {
    priority: 'Critical',
    target: '2h',
    windowLabel: '2-hour target deadline',
    description:
      'Service outages or checkout stoppages requiring immediate specialist attention.',
  },
  {
    priority: 'High',
    target: '8h',
    windowLabel: '8-hour target deadline',
    description:
      'Major workflow degradations blocking key teams or customer transactions.',
  },
  {
    priority: 'Medium',
    target: '24h',
    windowLabel: '24-hour target deadline',
    description:
      'Standard operational defects with a temporary workaround available.',
  },
  {
    priority: 'Low',
    target: '48h',
    windowLabel: '48-hour target deadline',
    description:
      'Minor UI inconsistencies or low-impact edge cases scheduled in normal queue.',
  },
]

export const WORKFLOW_STAGES = [
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
  'Reopened',
]

export const ROLE_EXPLANATIONS = [
  {
    id: 'reporters',
    eyebrow: 'FOR REPORTERS (USER)',
    title: 'Clear intake without technical guesswork',
    description:
      'Submit an incident with the affected module and plain description. Check similar active reports first, edit unassigned Open tickets if details change, and follow public replies without sorting through internal logs.',
    points: [
      'View only tickets you reported',
      'Public comment thread with the team',
      'Internal notes and stack traces stay hidden',
    ],
    previewType: 'reporter',
  },
  {
    id: 'developers',
    eyebrow: 'FOR SPECIALISTS (DEVELOPER)',
    title: 'Focused investigation on assigned work',
    description:
      'Report technical issues with suspected category and reproduction steps, or investigate tickets assigned to you. Record private internal notes, document the root cause, and submit resolution notes.',
    points: [
      'Access only reported or assigned incidents',
      'Private internal notes restricted to assignee & admin',
      'Reassigned work keeps prior investigation history',
    ],
    previewType: 'developer',
  },
  {
    id: 'admins',
    eyebrow: 'FOR COORDINATORS (ADMIN)',
    title: 'Informed assignment and lifecycle oversight',
    description:
      'Review specialization matches and live active workloads across the team, adjust official priority and SLA targets, close verified fixes, or reopen unresolved incidents with a recorded reason.',
    points: [
      'Advisory specialist ranking by match and workload',
      'Full visibility into active SLA deadlines & breaches',
      'Account deactivation blocked while active tickets remain',
    ],
    previewType: 'admin',
  },
]

export const EXAMPLE_INCIDENTS = [
  {
    reference: 'INC-A72F91',
    title: 'Checkout 504 timeout under peak load',
    affectedModule: 'Payment Gateway',
    suspectedCategory: 'Database',
    priority: 'High',
    target: '8h target',
    status: 'Resolved',
    reporterNote: 'Fictional sample • Public resolution posted',
    summary:
      'Customers saw gateway timeouts during order confirmation. Assigned Database specialist resolved connection pool saturation within the 8-hour target.',
  },
  {
    reference: 'INC-C18B04',
    title: 'Session cookie rejected after password reset',
    affectedModule: 'Authentication',
    suspectedCategory: 'Backend',
    priority: 'Critical',
    target: '2h target',
    status: 'In Progress',
    reporterNote: 'Fictional sample • Specialist investigating',
    summary:
      'Users could not stay signed in across browser reloads. Backend specialist assigned; active investigation tracked against the 2-hour deadline.',
  },
  {
    reference: 'INC-F49E12',
    title: 'Dashboard filter resets on page change',
    affectedModule: 'Dashboard',
    suspectedCategory: 'Frontend',
    priority: 'Low',
    target: '48h target',
    status: 'Open',
    reporterNote: 'Fictional sample • Awaiting assignment',
    summary:
      'Switching pagination pages clears the selected priority filter. Queued with a 48-hour target deadline and editable by the reporter while Open.',
  },
  {
    reference: 'INC-D03A77',
    title: 'Webhook delivery queue delayed 15 minutes',
    affectedModule: 'API Services',
    suspectedCategory: 'DevOps',
    priority: 'Medium',
    target: '24h target',
    status: 'Reopened',
    reporterNote: 'Fictional sample • Reopened by admin',
    summary:
      'Previous fix reduced retries but burst traffic triggered new delays. Reopened with a recorded reason while keeping the original deadline.',
  },
  {
    reference: 'INC-E84C19',
    title: 'Team member invite email not arriving',
    affectedModule: 'Notifications',
    suspectedCategory: 'Backend',
    priority: 'Medium',
    target: '24h target',
    status: 'Closed',
    reporterNote: 'Fictional sample • Closed after verification',
    summary:
      'SMTP relay credentials rotated cleanly. Verified by coordinator and moved from Resolved to Closed.',
  },
]

export const FAQ_ITEMS = [
  {
    id: 'sla-deadlines',
    question: 'Are the 2h, 8h, 24h, and 48h targets guaranteed fix times?',
    answer:
      'No. They are target resolution deadlines measured in continuous clock hours from ticket creation. IncidentFlow uses them to calculate whether an active ticket is On Track, At Risk (75% elapsed), or Breached, and whether a resolved ticket Met or Breached its target.',
  },
  {
    id: 'module-vs-category',
    question: 'Why does IncidentFlow separate Affected Module from Suspected Category?',
    answer:
      'A failure in one product area often originates in another technical layer—for example, a Payment Gateway timeout caused by Database connection exhaustion. Separating them lets reporters describe what broke while developers and admins route work to the right specialist.',
  },
  {
    id: 'internal-notes',
    question: 'Who can see internal notes and technical logs?',
    answer:
      'Only administrators and the currently assigned developer can create or view internal notes. Regular users—and even developers who reported a ticket that is assigned to someone else—only see public comments and sanitized status updates.',
  },
  {
    id: 'recommendations',
    question: 'Does IncidentFlow auto-assign developers automatically?',
    answer:
      'No. Recommendations are purely advisory for administrators. IncidentFlow ranks active developers by specialization match and current active workload (Open, In Progress, Reopened), and the administrator makes the final assignment choice.',
  },
  {
    id: 'reopened-tickets',
    question: 'What happens to deadlines and history when an incident is reopened?',
    answer:
      'Reopening requires an administrator and a recorded reason. Previous resolution details and SLA outcome are preserved in the activity timeline, the ticket resumes SLA tracking against its original deadline, and reopenedCount is incremented.',
  },
]
