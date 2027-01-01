/* Plain English names and pictures for units and word topics.
   [picture, English title, what you can do afterwards] */
import { deep } from "./deep";

export interface UnitName { pic: string; en: string; can: string }

const U: Record<string, [string, string, string]> = {
  L1: ["👋", "Saying hello", "greet people and say who you are"],
  L2: ["👩‍🍳", "Jobs and numbers", "say what you do and count"],
  L3: ["👨‍👩‍👧", "Family and languages", "talk about your family"],
  L4: ["🛋️", "Furniture and prices", "ask what something costs"],
  L5: ["🎒", "Things and colours", "ask what something is called"],
  L6: ["💻", "At the office", "say what you have and need"],
  L7: ["🎸", "Hobbies", "say what you can do and like"],
  L8: ["⏰", "Time and plans", "tell the time and make plans"],
  L9: ["🍕", "Food and drink", "order politely"],
  L10: ["🚆", "On the train", "travel and understand announcements"],
  L11: ["📅", "My day", "say what you did today"],
  L12: ["🎉", "Parties and seasons", "say where you went and when"],
  L13: ["🗺️", "Finding your way", "ask for directions"],
  L14: ["🏡", "My home", "describe your flat and whose things are whose"],
  L15: ["🏙️", "My neighbourhood", "say what you like about where you live"],
  L16: ["🏨", "At the hotel", "report a problem and set a time"],
  L17: ["💭", "Plans and dreams", "say what you want to do"],
  L18: ["🤒", "At the doctor", "explain what hurts and follow advice"],
  L19: ["🧔", "Describing people", "say what someone looks like"],
  L20: ["🧹", "Housework", "ask friends to help"],
  L21: ["🚦", "Rules", "say what is allowed and what isn't"],
  L22: ["👗", "Buying clothes", "compare things and choose"],
  L23: ["🌦️", "Weather and reasons", "say why"],
  L24: ["🎂", "Celebrations and wishes", "make polite wishes and say dates"],
  "A2.1": ["📷", "Family memories", "tell a story about the past"],
  "A2.2": ["📦", "Moving in", "say where things are and where they go"],
  "A2.3": ["🏖️", "Holidays", "describe places and things"],
  "A2.4": ["🛒", "Shopping and cooking", "ask for exactly the one you want"],
  "A2.5": ["🎭", "City and culture", "give reasons and opinions"],
  "A2.6": ["🏃", "Sport and health", "talk about habits and how you feel"],
  "A2.7": ["💼", "Finding a job", "talk about conditions and results"],
  "A2.8": ["🍽️", "Eating out", "ask very politely"],
  "A2.9": ["📚", "School and learning", "say what you had to do or could do before"],
  "A2.10": ["🏦", "Offices and banks", "ask questions the polite way"],
  "A2.11": ["🚗", "Car and rail", "use verbs like wait for and think about"],
  "A2.12": ["📱", "Media and tech", "say what is being done"],
  "A2.13": ["😎", "Character and style", "describe who you mean"],
  "A2.14": ["🌍", "Our future", "make plans, promises and predictions"],
  "B1.1": ["❤️", "Relationships", "talk about feelings and contrasts"],
  "B1.2": ["📖", "Life stories", "read and tell written stories"],
  "B1.3": ["🍀", "Lucky moments", "tell what had happened before"],
  "B1.4": ["🤝", "Applying for jobs", "write formal German"],
  "B1.5": ["💶", "Missed chances", "say what you would do or would have done"],
  "B1.6": ["🥗", "Healthy living", "give advice and compare"],
  "B1.7": ["⛰️", "Travelling Germany", "say exactly where you go and stay"],
  "B1.8": ["🌳", "Environment", "say what is done and what must be done"],
  "B1.9": ["🎓", "Education", "link two ideas in one sentence"],
  "B1.10": ["🎙️", "Misunderstandings", "give reasons and pass on what others said"],
  "B1.11": ["🗳️", "Politics and history", "keep long sentences in order"],
  "B1.12": ["🎪", "Culture and festivals", "add details to anything"],
  "B1.13": ["🧑‍🍳", "Cooking together", "sound natural with tiny words"],
  "B1.14": ["🏙️", "The world of tomorrow", "present a vision and defend it"],
  "B2.1": ["📣", "Media and opinions", "check claims and argue in a compact style"],
  "B2.2": ["🪞", "Friends and personality", "describe people in rich detail"],
  "B2.3": ["🤔", "Body language and feelings", "say how sure you are"],
  "B2.4": ["🧑‍🤝‍🧑", "Living together", "report what others claim, neutrally"],
  "B2.5": ["⚖️", "Rights and complaints", "write letters that get results"],
  "B2.6": ["📈", "In the company", "explain causes, actions and results"],
  "B2.7": ["🔬", "University and science", "give a talk and draw conclusions"],
  "B2.8": ["🌆", "Cities and climate", "imagine a different city and set conditions"],
  "B2.9": ["🎨", "Art and literature", "review books and switch between casual and formal"],
  "B2.10": ["🗣️", "Talking like a local", "understand regions, dialects and fast German"]
};

export const unitName = (l: { id: string; title: string; topic: string }): UnitName => {
  const n = U[l.id];
  const d = deep[l.id]?.unit;
  if (d) return { pic: d.pic, en: d.name, can: d.can };
  return n ? { pic: n[0], en: n[1], can: n[2] } : { pic: "📘", en: l.title, can: l.topic };
};

const T: Record<string, [string, string]> = {
  hallo: ["👋", "Hello and me"], beruf: ["👩‍🍳", "Jobs and numbers"], familie: ["👨‍👩‍👧", "Family"], wohnen: ["🛋️", "Furniture and colours"],
  dinge: ["🎒", "Everyday things"], buero: ["💻", "Office and tech"], freizeit: ["🎸", "Free time"], zeit: ["⏰", "Time and dates"],
  essen: ["🍕", "Food and drink"], reise: ["🚆", "Travel"], alltag: ["☕", "Daily life"], feste: ["🎉", "Parties and the year"],
  weg: ["🗺️", "Around town"], haus: ["🏡", "House and flat"], service: ["🛎️", "Service and plans"], koerper: ["🤒", "Body and health"],
  aussehen: ["🧔", "Looks and character"], haushalt: ["🧹", "Housework and rules"], kleidung: ["👗", "Clothes"], wetter: ["🌦️", "Weather and reasons"],
  grund: ["🧩", "The smallest words"], berufe2: ["👷", "Jobs and family"], einrichten: ["📦", "Moving and furnishing"], landschaft: ["🏖️", "Landscape and holidays"],
  einkaufen2: ["🛒", "Shopping and groceries"], stadt2: ["🎭", "City and culture"], sport2: ["🏃", "Sport and fitness"], gesund2: ["🩹", "Illness and feelings"],
  arbeit2: ["💼", "Working life"], restaurant2: ["🍽️", "Restaurant and guests"], lernen2: ["📚", "School and learning"], amt: ["🏦", "Post, bank, offices"],
  verkehr2: ["🚗", "Traffic and cars"], medien2: ["📱", "Media and tech"], eigenschaften: ["😎", "Qualities and clothes"], umwelt2: ["🌍", "Weather and environment"],
  verbinden: ["🔗", "Linking words and verbs"], mehr2: ["➕", "More daily life"], beziehung: ["❤️", "Relationships"], lebenslauf: ["📖", "Life stories"],
  wohnen3: ["🏘️", "Homes and neighbours"], beruf3: ["🤝", "Jobs and applications"], konsum: ["💶", "Money and shopping"], gesund3: ["🥗", "Health and lifestyle"],
  reise3: ["⛰️", "Travel and regions"], natur3: ["🌳", "Nature and climate"], schule3: ["🎓", "Education"], medien3: ["🎙️", "Media and communication"],
  gesellschaft3: ["🗳️", "Society and politics"], kultur3: ["🎪", "Culture and leisure"], essen3: ["🧑‍🍳", "Cooking and eating"], denken3: ["💬", "Opinions and arguments"],
  verben3: ["⚡", "Important verbs"], adjektive3: ["🏷️", "Adjectives you need"], dinge3: ["📐", "Material, amount, shape"], mehr3: ["➕", "More B1 words"],
  diskutieren4: ["📣", "Debating and convincing"], denken4: ["🧠", "Thinking"], charakter4: ["🪞", "Character and behaviour"], gefuehl4: ["🎢", "Strong feelings"],
  gesellschaft4: ["🧑‍🤝‍🧑", "Living together"], politik4: ["🏛️", "Politics and state"], recht4: ["⚖️", "Law and crime"], wirtschaft4: ["📈", "Business and trade"],
  arbeit4: ["🧑‍💼", "Work and career"], wissenschaft4: ["🔬", "Science and research"], technik4: ["🤖", "Tech and digital life"], umwelt4: ["🌱", "Environment and energy"],
  gesundheit4: ["🩺", "Medicine and mind"], kunst4: ["🎨", "Art, books, history"], alltag4: ["🗣️", "Advanced daily life"], bewegung4: ["🏃", "Verbs of movement"],
  redewendung4: ["🎭", "Idioms and fixed phrases"], adjektive4: ["🎯", "Precise adjectives"], verben4: ["🔧", "Precise verbs"], substantive4: ["💡", "Abstract nouns"]
};

export const themeName = (t: { id: string; title: string }) => ({ pic: T[t.id]?.[0] ?? "📘", en: T[t.id]?.[1] ?? t.title });

/** Who you talk to in each role-play, in English. */
const PARTNERS: Record<string, string> = {
  L1: "Lena, a guest at a flat party", L2: "Jonas, a colleague", L3: "Paul from your German class",
  L4: "a shop assistant in a furniture shop", L5: "a friend in a café", L6: "a colleague at the office", L7: "someone new in your German class",
  L8: "a friend on the phone", L9: "a waiter", L10: "a woman at the ticket desk", L11: "a colleague on Monday", L12: "a friend from your class",
  L13: "a stranger on the street", L14: "the landlady", L15: "your new neighbour", L16: "the hotel receptionist", L17: "an adviser at the language school",
  L18: "a doctor", L19: "a friend", L20: "your flatmate", L21: "your neighbour", L22: "a shop assistant", L23: "a colleague", L24: "a friend",
  "A2.1": "Grandma at the kitchen table", "A2.2": "your flatmate on moving day", "A2.3": "a travel agent", "A2.4": "a seller at the weekly market",
  "A2.5": "a friend", "A2.6": "a trainer at the gym", "A2.7": "the hiring manager", "A2.8": "a waiter", "A2.9": "your German teacher",
  "A2.10": "an official at the citizens' office", "A2.11": "a friend on the phone", "A2.12": "someone at the phone shop", "A2.13": "a friend", "A2.14": "a friend",
  "B1.1": "your best friend", "B1.2": "a journalist", "B1.3": "a neighbour in the stairwell", "B1.4": "the hiring manager", "B1.5": "customer service on the phone",
  "B1.6": "your family doctor", "B1.7": "a friend from southern Germany", "B1.8": "your flatmate", "B1.9": "a study adviser", "B1.10": "a friend",
  "B1.11": "someone you know at a dinner", "B1.12": "a colleague", "B1.13": "friends at a cooking evening", "B1.14": "an examiner in the B1 exam",
  "B2.1": "a debate partner on the radio", "B2.2": "a colleague over coffee", "B2.3": "a friend", "B2.4": "a social worker", "B2.5": "a local politician",
  "B2.6": "your boss", "B2.7": "an IT support person", "B2.8": "your sceptical uncle", "B2.9": "a museum guide", "B2.10": "a Berlin pub landlord",
};
export const partnerName = (id: string, fallback: string) => PARTNERS[id] ?? deep[id]?.unit?.partner ?? fallback;
