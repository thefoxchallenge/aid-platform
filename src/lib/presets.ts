/**
 * Scenario Presets & Sample University Data
 * One-click realistic student profiles for instant exploration.
 */

import type { CostOfAttendanceInput, FinancialAidInput } from "./refundCalculator";

/* ──────────────────────────────────────────────
 *  Scenario Presets (for Aid & Refund tab)
 * ────────────────────────────────────────────── */

export interface ScenarioPreset {
  id: string;
  label: string;
  description: string;
  coa: CostOfAttendanceInput;
  aid: FinancialAidInput;
  /** Optional: pre-filled course expenses for Course Expenses tab. */
  courses?: Array<{
    courseCode: string;
    title: string;
    books: number;
    labFees: number;
    software: number;
  }>;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "refund-surplus-off-campus",
    label: "Refund Surplus (Off-Campus)",
    description: "Junior living off-campus with strong aid package. Generates a ~$4,500 refund check to allocate.",
    coa: {
      tuition: 12000,
      fees: 1500,
      housing: 8000,
      housingBilledBySchool: false,
    },
    aid: {
      institutionalNonRefundable: { grants: 3000, scholarships: 2000 },
      refundableAid: { federalPellOrGrants: 6500, externalScholarships: 1000, federalLoans: 5500 },
    },
    courses: [
      { courseCode: "CS 301", title: "Data Structures", books: 120, labFees: 50, software: 0 },
      { courseCode: "MATH 250", title: "Linear Algebra", books: 95, labFees: 0, software: 40 },
      { courseCode: "ENG 200", title: "Technical Writing", books: 60, labFees: 0, software: 0 },
    ],
  },
  {
    id: "full-ride-restricted-cap",
    label: "Full Ride / Restricted Aid Cap",
    description: "High institutional awards exceed tuition. Demonstrates forfeited non-refundable aid (no cash refund).",
    coa: {
      tuition: 25000,
      fees: 2000,
      housing: 12000,
      housingBilledBySchool: true, // on-campus
    },
    aid: {
      institutionalNonRefundable: { grants: 20000, scholarships: 15000 }, // $35k > $39k billed? actually 25+2+12=39k
      refundableAid: { federalPellOrGrants: 0, externalScholarships: 2000, federalLoans: 0 },
    },
    courses: [
      { courseCode: "BIO 101", title: "General Biology", books: 180, labFees: 75, software: 0 },
      { courseCode: "CHEM 101", title: "General Chemistry", books: 200, labFees: 80, software: 0 },
    ],
  },
  {
    id: "out-of-pocket-gap",
    label: "Out-of-Pocket Gap",
    description: "Aid doesn't cover direct charges. Shows net amount owed to bursar + affordability resources.",
    coa: {
      tuition: 30000,
      fees: 2500,
      housing: 14000,
      housingBilledBySchool: true,
    },
    aid: {
      institutionalNonRefundable: { grants: 5000, scholarships: 3000 },
      refundableAid: { federalPellOrGrants: 6500, externalScholarships: 0, federalLoans: 5500 },
    },
    courses: [],
  },
  {
    id: "community-college-transfer",
    label: "Community College Transfer",
    description: "Lower tuition, commuter student. Small refund or balanced.",
    coa: {
      tuition: 4500,
      fees: 300,
      housing: 0, // living at home
      housingBilledBySchool: false,
    },
    aid: {
      institutionalNonRefundable: { grants: 2000, scholarships: 500 },
      refundableAid: { federalPellOrGrants: 3500, externalScholarships: 0, federalLoans: 2000 },
    },
    courses: [
      { courseCode: "BUS 101", title: "Intro to Business", books: 80, labFees: 0, software: 0 },
      { courseCode: "ECON 101", title: "Microeconomics", books: 90, labFees: 0, software: 0 },
    ],
  },
  {
    id: "grad-student",
    label: "Graduate Student",
    description: "Higher tuition, limited grants, relies on loans. Often out-of-pocket.",
    coa: {
      tuition: 22000,
      fees: 1800,
      housing: 15000,
      housingBilledBySchool: false,
    },
    aid: {
      institutionalNonRefundable: { grants: 2000, scholarships: 3000 },
      refundableAid: { federalPellOrGrants: 0, externalScholarships: 1000, federalLoans: 20500 },
    },
    courses: [],
  },
];

/* ──────────────────────────────────────────────
 *  Sample University Profiles (for Launch Prep tab)
 * ────────────────────────────────────────────── */

export interface UniversityProfile {
  id: string;
  name: string;
  shortName: string;
  location: string;
  type: "public" | "private" | "community-college";
  /** Packing list tailored to this school. */
  packingList: PackingCategory[];
  /** Dorm restrictions & policies. */
  dormRestrictions: DormRestriction[];
  /** Housing requirements (e.g., first-year live-on requirement). */
  housingRequirements: string[];
  /** Technology requirements / recommendations. */
  techRequirements: TechRequirement[];
  /** Estimated travel/shipping costs from common regions. */
  travelEstimates: TravelEstimate[];
}

export interface PackingCategory {
  category: string;
  items: PackingItem[];
}

export interface PackingItem {
  name: string;
  required: boolean;
  notes?: string;
  /** Estimated cost if student needs to buy. */
  estimatedCost?: number; // dollars
}

export interface DormRestriction {
  rule: string;
  details: string;
  severity: "strict" | "moderate" | "lenient";
}

export interface TechRequirement {
  item: string;
  spec: string;
  required: boolean;
  recommendedModels?: string[];
  estimatedCost?: number;
}

export interface TravelEstimate {
  fromRegion: string;
  method: "drive" | "fly" | "ship" | "train";
  estimatedCost: number; // dollars one-way
  estimatedTime: string;
  notes?: string;
}

export const SAMPLE_UNIVERSITIES: UniversityProfile[] = [
  {
    id: "state-u",
    name: "State University",
    shortName: "State U",
    location: "Capital City, ST",
    type: "public",
    packingList: [
      {
        category: "Bedding & Bath",
        items: [
          { name: "Twin XL Sheets (2 sets)", required: true, estimatedCost: 60 },
          { name: "Comforter/Blanket", required: true, estimatedCost: 40 },
          { name: "Towels (bath, hand, washcloth)", required: true, estimatedCost: 30 },
          { name: "Shower caddy", required: true, estimatedCost: 15 },
          { name: "Mattress topper (3\" recommended)", required: false, estimatedCost: 80 },
        ],
      },
      {
        category: "Room Essentials",
        items: [
          { name: "Desk lamp (LED)", required: true, estimatedCost: 25 },
          { name: "Surge protector (6+ outlets)", required: true, estimatedCost: 20 },
          { name: "Command hooks/strips (no nails allowed)", required: true, estimatedCost: 15 },
          { name: "Under-bed storage bins", required: false, estimatedCost: 30 },
          { name: "Small trash can", required: true, estimatedCost: 10 },
        ],
      },
      {
        category: "Kitchen (if suite-style)",
        items: [
          { name: "Microwave (compact, <700W)", required: false, estimatedCost: 60, notes: "Check wattage limit" },
          { name: "Mini fridge (<4.5 cu ft)", required: false, estimatedCost: 120, notes: "One per room max" },
          { name: "Reusable plates/bowls/utensils", required: false, estimatedCost: 20 },
        ],
      },
      {
        category: "Health & Safety",
        items: [
          { name: "First aid kit", required: true, estimatedCost: 15 },
          { name: "Prescription medications (semester supply)", required: true },
          { name: "Insurance card copy", required: true },
          { name: "Face masks / hand sanitizer", required: false, estimatedCost: 10 },
        ],
      },
    ],
    dormRestrictions: [
      { rule: "No candles, incense, or open flames", details: "Includes wax warmers; battery-operated only", severity: "strict" },
      { rule: "No nails, screws, or tape on walls", details: "Use Command strips only; $50 fine per hole", severity: "strict" },
      { rule: "Maximum microwave wattage: 700W", details: "Must be labeled; inspected at move-in", severity: "moderate" },
      { rule: "One mini-fridge per room (4.5 cu ft max)", details: "No full-size refrigerators", severity: "strict" },
      { rule: "Quiet hours: 10 PM – 8 AM weekdays, 1 AM – 10 AM weekends", details: "Enforced by RAs; violations = conduct points", severity: "moderate" },
      { rule: "No pets except service/ESA animals", details: "ESA requires documentation 30 days prior", severity: "strict" },
      { rule: "Guests: overnight max 3 nights/week", details: "Must register guests at front desk", severity: "moderate" },
    ],
    housingRequirements: [
      "First-year students required to live on campus (exemptions: local commuters, age 21+, married, dependent children).",
      "Second-year+ students may apply for on-campus housing via lottery (priority to honors, RAs, athletes).",
      "Off-campus housing allowed after first year; university maintains list of verified landlords.",
    ],
    techRequirements: [
      { item: "Laptop", spec: "Intel i5 / AMD Ryzen 5 or better; 16 GB RAM; 512 GB SSD; Windows 11 or macOS 13+", required: true, recommendedModels: ["Dell XPS 13", "MacBook Air M2/M3", "Lenovo ThinkPad X1 Carbon"], estimatedCost: 1000 },
      { item: "Microsoft Office 365", spec: "Provided free via university license", required: true, estimatedCost: 0 },
      { item: "Antivirus/EDR", spec: "CrowdStrike or Defender for Endpoint provided by IT", required: true, estimatedCost: 0 },
      { item: "External monitor (optional)", spec: "24\"+ 1080p for dorm desk setup", required: false, estimatedCost: 150 },
      { item: "Calculator", spec: "TI-84 Plus CE or equivalent for STEM courses", required: false, estimatedCost: 130 },
    ],
    travelEstimates: [
      { fromRegion: "In-State (within 3 hrs drive)", method: "drive", estimatedCost: 40, estimatedTime: "2-3 hours", notes: "Gas + tolls one-way; carpool saves 50%" },
      { fromRegion: "In-State (3-6 hrs drive)", method: "drive", estimatedCost: 80, estimatedTime: "4-6 hours" },
      { fromRegion: "Neighboring State", method: "fly", estimatedCost: 250, estimatedTime: "1.5 hrs flight + 2 hrs airport", notes: "Book 4+ weeks ahead for best fare" },
      { fromRegion: "Cross-Country", method: "fly", estimatedCost: 450, estimatedTime: "5-6 hrs flight + 3 hrs airport" },
      { fromRegion: "Cross-Country", method: "ship", estimatedCost: 300, estimatedTime: "5-7 business days", notes: "Ship boxes via UPS Ground; 5 boxes ≈ $300" },
    ],
  },
  {
    id: "liberal-arts-college",
    name: "Liberal Arts College",
    shortName: "LAC",
    location: "College Town, ST",
    type: "private",
    packingList: [
      {
        category: "Bedding & Bath",
        items: [
          { name: "Twin XL Sheets (2 sets)", required: true, estimatedCost: 60 },
          { name: "Comforter", required: true, estimatedCost: 40 },
          { name: "Towels", required: true, estimatedCost: 30 },
          { name: "Shower shoes (communal bathrooms)", required: true, estimatedCost: 10 },
        ],
      },
      {
        category: "Room Essentials",
        items: [
          { name: "Desk lamp", required: true, estimatedCost: 25 },
          { name: "Power strip with USB", required: true, estimatedCost: 20 },
          { name: "Command strips", required: true, estimatedCost: 15 },
          { name: "Area rug (5x7 max)", required: false, estimatedCost: 50 },
        ],
      },
    ],
    dormRestrictions: [
      { rule: "No cooking appliances in rooms", details: "Kitchenettes available on each floor", severity: "strict" },
      { rule: "No air conditioners (central AC provided)", details: "Medical exemption with documentation", severity: "strict" },
      { rule: "Wall decorations: Command strips only", details: "No tape, pins, putty", severity: "moderate" },
      { rule: "Gender-inclusive housing available", details: "Opt-in during housing application", severity: "lenient" },
      { rule: "Alcohol prohibited in first-year halls", details: "Campus-wide dry campus policy for all undergrads", severity: "strict" },
    ],
    housingRequirements: [
      "All four years guaranteed on-campus housing (residential college system).",
      "First-years assigned to specific residential colleges; upperclassmen choose via room draw.",
      "Very limited off-campus exceptions (senior year only, by petition).",
    ],
    techRequirements: [
      { item: "Laptop", spec: "MacBook Air/Pro or Windows ultrabook; 16 GB RAM min", required: true, estimatedCost: 1200 },
      { item: "iPad + Apple Pencil (recommended)", spec: "For handwritten notes in humanities seminars", required: false, estimatedCost: 500 },
      { item: "Microsoft Office / Google Workspace", spec: "Provided by college", required: true, estimatedCost: 0 },
    ],
    travelEstimates: [
      { fromRegion: "Regional (Northeast)", method: "train", estimatedCost: 80, estimatedTime: "3-4 hours", notes: "Amtrak + rideshare to campus" },
      { fromRegion: "Mid-Atlantic", method: "drive", estimatedCost: 60, estimatedTime: "3-4 hours" },
      { fromRegion: "Cross-Country", method: "fly", estimatedCost: 400, estimatedTime: "6 hrs + connections" },
    ],
  },
  {
    id: "community-college",
    name: "Metro Community College",
    shortName: "MCC",
    location: "Metro Area, ST",
    type: "community-college",
    packingList: [
      {
        category: "Commuter Essentials",
        items: [
          { name: "Backpack (laptop compartment)", required: true, estimatedCost: 50 },
          { name: "Insulated lunch bag", required: true, estimatedCost: 20 },
          { name: "Reusable water bottle", required: true, estimatedCost: 15 },
          { name: "Parking permit / transit pass", required: true, estimatedCost: 100, notes: "Per semester" },
        ],
      },
      {
        category: "Tech & Supplies",
        items: [
          { name: "Laptop or Chromebook", notes: "8 GB RAM minimum; ChromeOS or Windows", required: true, estimatedCost: 400 },
          { name: "Scientific calculator", notes: "TI-30XS or similar", required: true, estimatedCost: 20 },
        ],
      },
    ],
    dormRestrictions: [
      { rule: "No on-campus housing available", details: "Commuter campus only; student life center for between classes", severity: "strict" },
    ],
    housingRequirements: [
      "No on-campus housing. Students live at home or rent off-campus independently.",
      "Student life office maintains off-campus housing bulletin board and roommate matching.",
    ],
    techRequirements: [
      { item: "Laptop/Chromebook", spec: "8 GB RAM; 128 GB storage; webcam for hybrid classes", required: true, estimatedCost: 400 },
      { item: "Internet access", spec: "Broadband (25+ Mbps) for remote components", required: true, estimatedCost: 60 },
    ],
    travelEstimates: [
      { fromRegion: "Metro Area (bus/rail)", method: "drive", estimatedCost: 5, estimatedTime: "30-60 min", notes: "Daily commute cost" },
      { fromRegion: "Suburbs (30 mi)", method: "drive", estimatedCost: 15, estimatedTime: "45-60 min", notes: "Gas + parking per day" },
    ],
  },
];

/* ──────────────────────────────────────────────
 *  Resource Directory (for Resources tab)
 * ────────────────────────────────────────────── */

export interface ResourceEntry {
  id: string;
  name: string;
  description: string;
  category: "emergency-aid" | "tech-grant" | "textbook-assistance" | "housing-support" | "food-security" | "general";
  eligibility: string[];
  applyUrl: string;
  deadline?: string; // ISO date or "Rolling"
  amount?: string; // e.g., "Up to $1,000"
  universitySpecific?: string[]; // university IDs this applies to, empty = national
}

export const RESOURCE_DIRECTORY: ResourceEntry[] = [
  {
    id: "federal-pell",
    name: "Federal Pell Grant",
    description: "Need-based grant for undergraduates; does not require repayment. Applied automatically via FAFSA.",
    category: "emergency-aid",
    eligibility: ["Undergraduate student", "FAFSA filed", "EFC below threshold", "Not earned bachelor's degree"],
    applyUrl: "https://studentaid.gov/fafsa",
    deadline: "June 30 (academic year)",
    amount: "Up to $7,395 (2024-25)",
  },
  {
    id: "fseog",
    name: "FSEOG (Federal Supplemental Educational Opportunity Grant)",
    description: "Campus-based grant for students with exceptional financial need. Limited funds; apply early via FAFSA.",
    category: "emergency-aid",
    eligibility: ["Pell Grant eligible", "Exceptional financial need", "Undergraduate"],
    applyUrl: "https://studentaid.gov/fafsa",
    deadline: "Varies by school (often early spring)",
    amount: "$100 – $4,000/year",
  },
  {
    id: "emergency-aid-fund",
    name: "College Emergency Aid Fund",
    description: "Institutional emergency grants for unexpected expenses (medical, car repair, housing crisis). No repayment.",
    category: "emergency-aid",
    eligibility: ["Enrolled student", "Documented emergency", "Financial need"],
    applyUrl: "/campus/emergency-aid", // placeholder - school-specific
    deadline: "Rolling",
    amount: "Up to $1,500 per incident",
    universitySpecific: ["state-u", "liberal-arts-college"],
  },
  {
    id: "tech-grant-federal",
    name: "Federal TRIO / GEAR UP Technology Grants",
    description: "Grants for eligible low-income/first-gen students to purchase laptops, software, internet access.",
    category: "tech-grant",
    eligibility: ["TRIO/GEAR UP participant", "First-generation or low-income", "Enrolled in participating program"],
    applyUrl: "https://www2.ed.gov/programs/triostudsupp/index.html",
    deadline: "Program-specific",
    amount: "Up to $2,500 for technology",
  },
  {
    id: "textbook-assistance",
    name: "Textbook Assistance Program",
    description: "Campus bookstore vouchers or library textbook lending for high-cost courses.",
    category: "textbook-assistance",
    eligibility: ["Financial need (FAFSA on file)", "Enrolled in courses with >$100 textbook costs"],
    applyUrl: "/campus/textbook-assist",
    deadline: "First week of classes",
    amount: "Up to $500/semester",
    universitySpecific: ["state-u"],
  },
  {
    id: "housing-emergency",
    name: "Emergency Housing Assistance",
    description: "Short-term hotel vouchers, deposit assistance, or rapid rehousing for students facing homelessness.",
    category: "housing-support",
    eligibility: ["Enrolled student", "Housing instability/homelessness", "Connected with campus basic needs center"],
    applyUrl: "/campus/basic-needs",
    deadline: "Rolling",
    amount: "Varies",
  },
  {
    id: "snap-benefits",
    name: "SNAP (Food Stamps) for Students",
    description: "Monthly food benefits. Students may qualify if working 20+ hrs/week, in work-study, or have dependents.",
    category: "food-security",
    eligibility: ["US citizen/eligible non-citizen", "Income below 130% FPL", "Student exemptions apply"],
    applyUrl: "https://www.fns.usda.gov/snap/apply",
    deadline: "Rolling",
    amount: "Up to $291/month (1 person)",
  },
  {
    id: "scholarship-search",
    name: "Fastweb / Scholarships.com / College Board Search",
    description: "Free scholarship matching databases. Filter by major, demographics, interests.",
    category: "general",
    eligibility: ["Any student"],
    applyUrl: "https://www.fastweb.com",
    deadline: "Varies by scholarship",
    amount: "Varies",
  },
];

/* ──────────────────────────────────────────────
 *  Default Empty State Helpers
 * ────────────────────────────────────────────── */

export function emptyCoa(): CostOfAttendanceInput {
  return { tuition: 0, fees: 0, housing: 0, housingBilledBySchool: false };
}

export function emptyAid(): FinancialAidInput {
  return {
    institutionalNonRefundable: { grants: 0, scholarships: 0 },
    refundableAid: { federalPellOrGrants: 0, externalScholarships: 0, federalLoans: 0 },
  };
}