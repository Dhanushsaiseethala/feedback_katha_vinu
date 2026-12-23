/**
 * The standard feedback questions, loaded for every temple by the seed.
 * Admins can edit, add, reorder or remove questions per temple in the admin panel.
 *
 * Telugu wording: NEEDS REVIEW by a native speaker before launch.
 */

export type QuestionTypeName = "SINGLE" | "MULTI" | "STARS" | "SMILEYS" | "TEXT";

export interface SeedFeedbackQuestion {
  type: QuestionTypeName;
  required: boolean;
  en: string;
  te: string;
  optionsEn?: string[];
  optionsTe?: string[];
  /** MULTI only: options that cannot be combined with others (e.g. "No"). */
  exclusiveOptions?: number[];
}

export const FEEDBACK_QUESTIONS: SeedFeedbackQuestion[] = [
  {
    type: "SINGLE",
    required: true,
    en: "Have you completed your darshan?",
    te: "మీ దర్శనం పూర్తయిందా?",
    optionsEn: ["Yes", "Not yet"],
    optionsTe: ["అవును", "ఇంకా లేదు"],
  },
  {
    type: "STARS",
    required: true,
    en: "How was your overall visit?",
    te: "మీ మొత్తం సందర్శన ఎలా ఉంది?",
  },
  {
    type: "SINGLE",
    required: false,
    en: "How long did you wait for darshan?",
    te: "దర్శనం కోసం మీరు ఎంతసేపు వేచి ఉన్నారు?",
    optionsEn: ["Under 30 min", "30 min – 1 hr", "1 – 3 hrs", "Over 3 hrs"],
    optionsTe: ["30 నిమిషాల లోపు", "30 నిమిషాలు – 1 గంట", "1 – 3 గంటలు", "3 గంటలకు పైగా"],
  },
  {
    type: "SMILEYS",
    required: false,
    en: "How clean were the temple, toilets and drinking water areas?",
    te: "ఆలయం, మరుగుదొడ్లు, త్రాగునీటి ప్రదేశాలు ఎంత శుభ్రంగా ఉన్నాయి?",
  },
  {
    type: "SMILEYS",
    required: false,
    en: "How helpful and polite were the staff?",
    te: "సిబ్బంది ఎంత సహాయకరంగా, మర్యాదగా ఉన్నారు?",
  },
  {
    type: "SMILEYS",
    required: false,
    en: "How easy was it to find your way (signboards, queue lines, counters)?",
    te: "దారి తెలుసుకోవడం (సూచిక బోర్డులు, క్యూ లైన్లు, కౌంటర్లు) ఎంత సులభంగా ఉంది?",
  },
  {
    type: "MULTI",
    required: false,
    en: "Were you asked to pay more than the displayed price for anything?",
    te: "దేనికైనా ప్రదర్శించిన ధర కంటే ఎక్కువ చెల్లించమని మిమ్మల్ని అడిగారా?",
    optionsEn: ["No", "Yes: parking", "Yes: puja or ticket", "Yes: shops", "Yes: other"],
    optionsTe: ["లేదు", "అవును: పార్కింగ్", "అవును: పూజ లేదా టికెట్", "అవును: దుకాణాలు", "అవును: ఇతరం"],
    exclusiveOptions: [0],
  },
  {
    type: "SINGLE",
    required: false,
    en: "Were the facilities suitable for elderly people, children and people with disabilities?",
    te: "వృద్ధులు, పిల్లలు, దివ్యాంగుల కోసం సౌకర్యాలు అనుకూలంగా ఉన్నాయా?",
    optionsEn: ["Yes", "Partly", "No", "Not sure"],
    optionsTe: ["అవును", "కొంతవరకు", "లేదు", "చెప్పలేను"],
  },
  {
    type: "SINGLE",
    required: false,
    en: "Would you recommend visiting this temple to family and friends?",
    te: "ఈ ఆలయాన్ని సందర్శించమని మీ కుటుంబ సభ్యులకు, స్నేహితులకు సూచిస్తారా?",
    optionsEn: ["Yes", "Maybe", "No"],
    optionsTe: ["అవును", "బహుశా", "లేదు"],
  },
  {
    type: "TEXT",
    required: false,
    en: "What should we improve?",
    te: "మేము ఏమి మెరుగుపరచాలి?",
  },
];
