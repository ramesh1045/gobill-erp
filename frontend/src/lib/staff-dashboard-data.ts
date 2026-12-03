// Demo dataset powering the Staff Dashboard (/app/staff-dashboard).
// All values are local demo data scoped to a single signed-in staff member.
// Swap each getter for a staff-scoped API call (staff, lead, customer,
// follow-up, call log, task, attendance, performance) without touching the UI.

export const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export type StaffProfile = {
  id: string;
  name: string;
  code: string;
  role: string;
  email: string;
  mobile: string;
  branch: string;
  reportingTo: string;
  joined: string;
  status: "Active" | "Inactive";
};

export const staffProfile: StaffProfile = {
  id: "STF-1042",
  name: "Arun Kumar",
  code: "STF-1042",
  role: "Sales Executive",
  email: "arun.kumar@gobillerp.com",
  mobile: "+91 98407 22110",
  branch: "Chennai — Anna Nagar",
  reportingTo: "Priya Raman (Sales Manager)",
  joined: "2024-11-04",
  status: "Active",
};

export type LeadStage =
  "New Lead" | "Contacted" | "Follow-up" | "Negotiation" | "Closed Won" | "Closed Lost";

export const LEAD_STAGES: LeadStage[] = [
  "New Lead",
  "Contacted",
  "Follow-up",
  "Negotiation",
  "Closed Won",
  "Closed Lost",
];

export type StaffLead = {
  id: string;
  name: string;
  company: string;
  mobile: string;
  email: string;
  source: string;
  assignedStaff: string;
  stage: LeadStage;
  lastActivity: string;
  nextFollowUp: string;
  dealValue: number;
  remarks: string;
  notes: { at: string; text: string }[];
};

export const staffLeads: StaffLead[] = [
  {
    id: "LD-2041",
    name: "Ravi Shankar",
    company: "Shankar Traders",
    mobile: "+91 98410 11223",
    email: "ravi@shankartraders.in",
    source: "Website",
    assignedStaff: "Arun Kumar",
    stage: "Negotiation",
    lastActivity: "2026-08-24",
    nextFollowUp: "2026-08-26",
    dealValue: 48000,
    remarks: "Wants 3-branch pricing",
    notes: [{ at: "2026-08-24", text: "Shared enterprise quote." }],
  },
  {
    id: "LD-2042",
    name: "Meena Iyer",
    company: "Iyer Textiles",
    mobile: "+91 90031 44556",
    email: "meena@iyertex.com",
    source: "Referral",
    assignedStaff: "Arun Kumar",
    stage: "Follow-up",
    lastActivity: "2026-08-23",
    nextFollowUp: "2026-08-26",
    dealValue: 26000,
    remarks: "Comparing with Tally",
    notes: [],
  },
  {
    id: "LD-2043",
    name: "Sathish Babu",
    company: "SB Electricals",
    mobile: "+91 99622 77881",
    email: "sathish@sbelectricals.in",
    source: "Cold Call",
    assignedStaff: "Arun Kumar",
    stage: "Contacted",
    lastActivity: "2026-08-22",
    nextFollowUp: "2026-08-27",
    dealValue: 18000,
    remarks: "Asked for demo next week",
    notes: [],
  },
  {
    id: "LD-2044",
    name: "Nithya Prasad",
    company: "Nithya Pharma",
    mobile: "+91 98844 33221",
    email: "nithya@nithyapharma.in",
    source: "Exhibition",
    assignedStaff: "Arun Kumar",
    stage: "New Lead",
    lastActivity: "2026-08-25",
    nextFollowUp: "2026-08-28",
    dealValue: 55000,
    remarks: "Multi-location pharmacy chain",
    notes: [],
  },
  {
    id: "LD-2045",
    name: "Karthik Menon",
    company: "Menon Hardware",
    mobile: "+91 94440 55667",
    email: "karthik@menonhw.in",
    source: "Facebook Ads",
    assignedStaff: "Arun Kumar",
    stage: "Closed Won",
    lastActivity: "2026-08-18",
    nextFollowUp: "—",
    dealValue: 32000,
    remarks: "Annual plan purchased",
    notes: [],
  },
  {
    id: "LD-2046",
    name: "Divya Ramesh",
    company: "Divya Boutique",
    mobile: "+91 90807 22114",
    email: "divya@divyaboutique.in",
    source: "Instagram",
    assignedStaff: "Arun Kumar",
    stage: "Closed Lost",
    lastActivity: "2026-08-15",
    nextFollowUp: "—",
    dealValue: 12000,
    remarks: "Budget constraint",
    notes: [],
  },
  {
    id: "LD-2047",
    name: "Gopal Verma",
    company: "Verma Agencies",
    mobile: "+91 98866 90011",
    email: "gopal@vermaagencies.in",
    source: "Website",
    assignedStaff: "Arun Kumar",
    stage: "Follow-up",
    lastActivity: "2026-08-25",
    nextFollowUp: "2026-08-29",
    dealValue: 21000,
    remarks: "Needs GST filing add-on",
    notes: [],
  },
  {
    id: "LD-2048",
    name: "Fathima Noor",
    company: "Noor Supermarket",
    mobile: "+91 97899 12345",
    email: "fathima@noormart.in",
    source: "Referral",
    assignedStaff: "Arun Kumar",
    stage: "Negotiation",
    lastActivity: "2026-08-24",
    nextFollowUp: "2026-08-30",
    dealValue: 64000,
    remarks: "POS + inventory bundle",
    notes: [],
  },
];

export type StaffFollowUp = {
  id: string;
  customer: string;
  type: "Call" | "Visit" | "Email" | "WhatsApp" | "Demo";
  date: string;
  time: string;
  status: "Pending" | "Completed" | "Rescheduled" | "Overdue";
  priority: "High" | "Medium" | "Low";
  assignedStaff: string;
  notes: string;
};

export const staffFollowUps: StaffFollowUp[] = [
  {
    id: "FU-5011",
    customer: "Shankar Traders",
    type: "Call",
    date: "2026-08-26",
    time: "10:30",
    status: "Pending",
    priority: "High",
    assignedStaff: "Arun Kumar",
    notes: "Discuss final pricing",
  },
  {
    id: "FU-5012",
    customer: "Iyer Textiles",
    type: "Demo",
    date: "2026-08-26",
    time: "15:00",
    status: "Pending",
    priority: "High",
    assignedStaff: "Arun Kumar",
    notes: "Live billing walkthrough",
  },
  {
    id: "FU-5013",
    customer: "Noor Supermarket",
    type: "Visit",
    date: "2026-08-26",
    time: "17:30",
    status: "Pending",
    priority: "Medium",
    assignedStaff: "Arun Kumar",
    notes: "On-site POS check",
  },
  {
    id: "FU-5014",
    customer: "SB Electricals",
    type: "WhatsApp",
    date: "2026-08-27",
    time: "11:00",
    status: "Pending",
    priority: "Low",
    assignedStaff: "Arun Kumar",
    notes: "Send brochure",
  },
  {
    id: "FU-5015",
    customer: "Verma Agencies",
    type: "Call",
    date: "2026-08-24",
    time: "12:00",
    status: "Overdue",
    priority: "High",
    assignedStaff: "Arun Kumar",
    notes: "Missed — retry",
  },
  {
    id: "FU-5016",
    customer: "Menon Hardware",
    type: "Email",
    date: "2026-08-19",
    time: "09:30",
    status: "Completed",
    priority: "Medium",
    assignedStaff: "Arun Kumar",
    notes: "Invoice shared",
  },
  {
    id: "FU-5017",
    customer: "Nithya Pharma",
    type: "Call",
    date: "2026-08-28",
    time: "16:00",
    status: "Pending",
    priority: "Medium",
    assignedStaff: "Arun Kumar",
    notes: "Introductory call",
  },
];

export type CallOutcome =
  | "Connected"
  | "Not Answered"
  | "Callback Requested"
  | "Interested"
  | "Not Interested"
  | "Follow-up Required";

export const CALL_OUTCOMES: CallOutcome[] = [
  "Connected",
  "Not Answered",
  "Callback Requested",
  "Interested",
  "Not Interested",
  "Follow-up Required",
];

export type StaffCallLog = {
  id: string;
  contactName: string;
  mobile: string;
  date: string;
  time: string;
  callType: "Incoming" | "Outgoing" | "Missed";
  duration: string;
  outcome: CallOutcome;
  notes: string;
  nextFollowUp: string;
};

export const staffCallLogs: StaffCallLog[] = [
  {
    id: "CL-8801",
    contactName: "Ravi Shankar",
    mobile: "+91 98410 11223",
    date: "2026-08-25",
    time: "10:12",
    callType: "Outgoing",
    duration: "08:24",
    outcome: "Interested",
    notes: "Wants multi-branch quote",
    nextFollowUp: "2026-08-26",
  },
  {
    id: "CL-8802",
    contactName: "Meena Iyer",
    mobile: "+91 90031 44556",
    date: "2026-08-25",
    time: "11:40",
    callType: "Outgoing",
    duration: "04:02",
    outcome: "Callback Requested",
    notes: "Busy, call after 4 PM",
    nextFollowUp: "2026-08-26",
  },
  {
    id: "CL-8803",
    contactName: "Sathish Babu",
    mobile: "+91 99622 77881",
    date: "2026-08-24",
    time: "15:05",
    callType: "Outgoing",
    duration: "00:00",
    outcome: "Not Answered",
    notes: "No response",
    nextFollowUp: "2026-08-27",
  },
  {
    id: "CL-8804",
    contactName: "Fathima Noor",
    mobile: "+91 97899 12345",
    date: "2026-08-24",
    time: "16:45",
    callType: "Incoming",
    duration: "12:36",
    outcome: "Follow-up Required",
    notes: "Needs inventory demo",
    nextFollowUp: "2026-08-30",
  },
  {
    id: "CL-8805",
    contactName: "Divya Ramesh",
    mobile: "+91 90807 22114",
    date: "2026-08-15",
    time: "13:20",
    callType: "Outgoing",
    duration: "03:15",
    outcome: "Not Interested",
    notes: "Budget not approved",
    nextFollowUp: "—",
  },
  {
    id: "CL-8806",
    contactName: "Karthik Menon",
    mobile: "+91 94440 55667",
    date: "2026-08-18",
    time: "09:55",
    callType: "Outgoing",
    duration: "06:48",
    outcome: "Connected",
    notes: "Confirmed annual plan",
    nextFollowUp: "—",
  },
  {
    id: "CL-8807",
    contactName: "Gopal Verma",
    mobile: "+91 98866 90011",
    date: "2026-08-25",
    time: "18:02",
    callType: "Outgoing",
    duration: "05:11",
    outcome: "Follow-up Required",
    notes: "GST add-on pricing",
    nextFollowUp: "2026-08-29",
  },
];

export type StaffTask = {
  id: string;
  title: string;
  assignedDate: string;
  dueDate: string;
  priority: "High" | "Medium" | "Low";
  status: "To Do" | "In Progress" | "Completed" | "Overdue";
  related: string;
};

export const staffTasks: StaffTask[] = [
  {
    id: "TSK-3301",
    title: "Prepare enterprise quote",
    assignedDate: "2026-08-24",
    dueDate: "2026-08-26",
    priority: "High",
    status: "In Progress",
    related: "Shankar Traders",
  },
  {
    id: "TSK-3302",
    title: "Schedule billing demo",
    assignedDate: "2026-08-23",
    dueDate: "2026-08-26",
    priority: "High",
    status: "To Do",
    related: "Iyer Textiles",
  },
  {
    id: "TSK-3303",
    title: "Collect KYC documents",
    assignedDate: "2026-08-20",
    dueDate: "2026-08-23",
    priority: "Medium",
    status: "Overdue",
    related: "Verma Agencies",
  },
  {
    id: "TSK-3304",
    title: "Share GST add-on pricing",
    assignedDate: "2026-08-25",
    dueDate: "2026-08-29",
    priority: "Medium",
    status: "To Do",
    related: "Verma Agencies",
  },
  {
    id: "TSK-3305",
    title: "Onboard new customer",
    assignedDate: "2026-08-18",
    dueDate: "2026-08-19",
    priority: "High",
    status: "Completed",
    related: "Menon Hardware",
  },
  {
    id: "TSK-3306",
    title: "Update lead remarks",
    assignedDate: "2026-08-22",
    dueDate: "2026-08-24",
    priority: "Low",
    status: "Completed",
    related: "SB Electricals",
  },
  {
    id: "TSK-3307",
    title: "Plan supermarket site visit",
    assignedDate: "2026-08-25",
    dueDate: "2026-08-27",
    priority: "High",
    status: "In Progress",
    related: "Noor Supermarket",
  },
];

export type StaffDeal = {
  id: string;
  lead: string;
  dealValue: number;
  status: "Closed Won" | "Closed Lost" | "Open";
  closingDate: string;
  assignedStaff: string;
  remarks: string;
  lossReason?: string;
};

export const staffDeals: StaffDeal[] = [
  {
    id: "DL-9001",
    lead: "Menon Hardware",
    dealValue: 32000,
    status: "Closed Won",
    closingDate: "2026-08-18",
    assignedStaff: "Arun Kumar",
    remarks: "Annual Pro plan",
  },
  {
    id: "DL-9002",
    lead: "Divya Boutique",
    dealValue: 12000,
    status: "Closed Lost",
    closingDate: "2026-08-15",
    assignedStaff: "Arun Kumar",
    remarks: "Deferred to next quarter",
    lossReason: "Budget constraint",
  },
  {
    id: "DL-9003",
    lead: "Anand Steels",
    dealValue: 45000,
    status: "Closed Won",
    closingDate: "2026-08-08",
    assignedStaff: "Arun Kumar",
    remarks: "3-branch licence",
  },
  {
    id: "DL-9004",
    lead: "Shankar Traders",
    dealValue: 48000,
    status: "Open",
    closingDate: "—",
    assignedStaff: "Arun Kumar",
    remarks: "In negotiation",
  },
  {
    id: "DL-9005",
    lead: "Noor Supermarket",
    dealValue: 64000,
    status: "Open",
    closingDate: "—",
    assignedStaff: "Arun Kumar",
    remarks: "POS bundle pending approval",
  },
];

export type AttendanceRow = {
  date: string;
  checkIn: string;
  checkOut: string;
  hours: number;
  status: "Present" | "Half Day" | "Leave" | "Absent" | "Week Off";
};

export const staffAttendance: AttendanceRow[] = [
  { date: "2026-08-26", checkIn: "09:34", checkOut: "—", hours: 0, status: "Present" },
  { date: "2026-08-25", checkIn: "09:28", checkOut: "18:42", hours: 9.2, status: "Present" },
  { date: "2026-08-24", checkIn: "09:51", checkOut: "18:20", hours: 8.5, status: "Present" },
  { date: "2026-08-23", checkIn: "—", checkOut: "—", hours: 0, status: "Week Off" },
  { date: "2026-08-22", checkIn: "10:05", checkOut: "14:10", hours: 4.1, status: "Half Day" },
  { date: "2026-08-21", checkIn: "09:22", checkOut: "18:35", hours: 9.2, status: "Present" },
  { date: "2026-08-20", checkIn: "—", checkOut: "—", hours: 0, status: "Leave" },
  { date: "2026-08-19", checkIn: "09:18", checkOut: "18:48", hours: 9.5, status: "Present" },
];

export const staffMonthlyAttendance = {
  month: "August 2026",
  workingDays: 26,
  present: 19,
  halfDays: 1,
  leaves: 2,
  absent: 0,
  totalHours: 168.4,
};

export type MonthlyPerf = {
  month: string;
  leads: number;
  converted: number;
  calls: number;
  followUps: number;
  value: number;
};

export const staffMonthly: MonthlyPerf[] = [
  { month: "Mar", leads: 22, converted: 5, calls: 88, followUps: 61, value: 128000 },
  { month: "Apr", leads: 26, converted: 7, calls: 104, followUps: 72, value: 176000 },
  { month: "May", leads: 24, converted: 6, calls: 96, followUps: 68, value: 152000 },
  { month: "Jun", leads: 31, converted: 9, calls: 121, followUps: 84, value: 224000 },
  { month: "Jul", leads: 28, converted: 8, calls: 112, followUps: 79, value: 198000 },
  { month: "Aug", leads: 33, converted: 11, calls: 129, followUps: 91, value: 264000 },
];

/** Roll-up KPIs for the signed-in staff member. */
export function staffMetrics(
  leads: StaffLead[] = staffLeads,
  followUps: StaffFollowUp[] = staffFollowUps,
  tasks: StaffTask[] = staffTasks,
  calls: StaffCallLog[] = staffCallLogs,
  deals: StaffDeal[] = staffDeals,
) {
  const today = "2026-08-26";
  const assignedLeads = leads.length;
  const convertedLeads = leads.filter((l) => l.stage === "Closed Won").length;
  const todayFollowUps = followUps.filter(
    (f) => f.date === today && f.status !== "Completed",
  ).length;
  const pendingTasks = tasks.filter((t) => t.status !== "Completed").length;
  const completedTasks = tasks.filter((t) => t.status === "Completed").length;
  const wonDeals = deals.filter((d) => d.status === "Closed Won");
  const dealsClosed = wonDeals.length;
  const dealValue = wonDeals.reduce((s, d) => s + d.dealValue, 0);
  const followUpsCompleted = followUps.filter((f) => f.status === "Completed").length;
  const conversionRate = assignedLeads ? Math.round((convertedLeads / assignedLeads) * 100) : 0;
  const taskCompletionRate = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const performanceScore = Math.min(
    100,
    Math.round(
      conversionRate * 0.4 + taskCompletionRate * 0.3 + Math.min(100, calls.length * 4) * 0.3,
    ),
  );
  return {
    today,
    assignedLeads,
    convertedLeads,
    conversionRate,
    todayFollowUps,
    pendingTasks,
    completedTasks,
    taskCompletionRate,
    dealsClosed,
    dealValue,
    followUpsCompleted,
    callsCompleted: calls.filter((c) => c.outcome !== "Not Answered").length,
    totalCalls: calls.length,
    performanceScore,
    attendanceStatus: staffAttendance[0]?.status ?? "—",
    checkIn: staffAttendance[0]?.checkIn ?? "—",
  };
}

/** Lead stage distribution for the pipeline strip. */
export function leadStageMix(leads: StaffLead[] = staffLeads) {
  return LEAD_STAGES.map((stage) => ({
    stage,
    count: leads.filter((l) => l.stage === stage).length,
  }));
}
