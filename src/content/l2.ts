/* L2 · Beruf & Zahlen — aligned to Menschen A1.1. Original content. */
import type { Lektion } from "./types";

const l2: Omit<Lektion, "level" | "label"> = {
  "id": "L2",
  "line": "U2",
  "color": "#e0442b",
  "title": "Beruf & Zahlen",
  "topic": "Jobs, studies, family status, numbers 0–100",
  "vocab": [
    ["arbeiten", "to work"],
    ["studieren", "to study (at uni)"],
    ["lernen", "to learn"],
    ["machen", "to do / to make"],
    ["der Beruf", "the job"],
    ["der Student", "the student (man)"],
    ["die Studentin", "the student (woman)"],
    ["der Lehrer", "the teacher (man)"],
    ["die Lehrerin", "the teacher (woman)"],
    ["der Arzt", "the doctor (man)"],
    ["die Ärztin", "the doctor (woman)"],
    ["der Ingenieur", "the engineer"],
    ["der Informatiker", "the computer scientist"],
    ["der Kellner", "the waiter"],
    ["die Firma", "the company"],
    ["alt", "old"],
    ["richtig", "right / correct"],
    ["falsch", "wrong"],
    ["nicht", "not"],
    ["das Jahr", "the year"]
  ],
  "numbers": 100,
  "sentences": [
    {
      "de": "Was machst du beruflich?",
      "en": "What do you do for a living?",
      "alt": ["What do you do for work?", "What is your job?", "What's your job?"]
    },
    {
      "de": "Ich bin Student.",
      "en": "I am a student.",
      "alt": ["I'm a student."]
    },
    {
      "de": "Sie ist Ärztin.",
      "en": "She is a doctor.",
      "alt": ["She's a doctor."]
    },
    {
      "de": "Ich arbeite als Kellner.",
      "en": "I work as a waiter.",
      "alt": []
    },
    {
      "de": "Er arbeitet bei Siemens.",
      "en": "He works at Siemens.",
      "alt": ["He works for Siemens."]
    },
    {
      "de": "Wir wohnen in München.",
      "en": "We live in Munich.",
      "alt": []
    },
    {
      "de": "Ihr lernt Deutsch.",
      "en": "You guys are learning German.",
      "alt": ["You are learning German.", "You all are learning German.", "You learn German.", "You guys learn German."]
    },
    {
      "de": "Sie studieren Informatik.",
      "en": "They study computer science.",
      "alt": ["You study computer science.", "They are studying computer science."]
    },
    {
      "de": "Ich arbeite nicht.",
      "en": "I do not work.",
      "alt": ["I don't work.", "I am not working.", "I'm not working."]
    },
    {
      "de": "Das ist nicht richtig.",
      "en": "That is not right.",
      "alt": ["That's not right.", "That is not correct.", "That isn't right.", "That's not correct."]
    },
    {
      "de": "Wie alt bist du?",
      "en": "How old are you?",
      "alt": []
    },
    {
      "de": "Ich bin zwanzig Jahre alt.",
      "en": "I am twenty years old.",
      "alt": ["I'm twenty years old.", "I am 20 years old.", "I'm 20 years old."]
    },
    {
      "de": "Sie arbeitet als Ingenieurin in Berlin.",
      "en": "She works as an engineer in Berlin.",
      "alt": []
    },
    {
      "de": "Er ist Lehrer und wohnt in Köln.",
      "en": "He is a teacher and lives in Cologne.",
      "alt": ["He's a teacher and lives in Cologne."]
    }
  ],
  "gaps": [
    {
      "text": "Wir ___ in Hamburg.",
      "options": ["wohnen", "wohnt", "wohnst"],
      "why": "wir → -en: wir wohnen.",
      "en": "We live in Hamburg."
    },
    {
      "text": "Ihr ___ Deutsch.",
      "options": ["lernt", "lernen", "lernst"],
      "why": "ihr → -t: ihr lernt.",
      "en": "You guys learn German."
    },
    {
      "text": "Er ___ bei BMW.",
      "options": ["arbeitet", "arbeitt", "arbeiten"],
      "why": "The stem arbeit- ends in -t, so add an extra e: er arbeitet.",
      "en": "He works at BMW."
    },
    {
      "text": "Du ___ als Lehrer.",
      "options": ["arbeitest", "arbeitst", "arbeiten"],
      "why": "Stem ends in -t → du arbeitest (extra e).",
      "en": "You work as a teacher."
    },
    {
      "text": "Ich arbeite ___ Ingenieur.",
      "options": ["als", "bei", "in"],
      "why": "als + job.",
      "en": "I work as an engineer."
    },
    {
      "text": "Sie arbeitet ___ Siemens.",
      "options": ["bei", "als", "in"],
      "why": "bei + company.",
      "en": "She works at Siemens."
    },
    {
      "text": "Er wohnt ___ Köln.",
      "options": ["in", "bei", "als"],
      "why": "in + city or country.",
      "en": "He lives in Cologne."
    },
    {
      "text": "Anna ist ___.",
      "options": ["Lehrerin", "Lehrer", "Lehrerinnen"],
      "why": "A woman → add -in: Lehrerin.",
      "en": "Anna is a teacher."
    },
    {
      "text": "Ich bin ___.",
      "options": ["Student", "ein Student", "der Student"],
      "why": "No article with jobs: Ich bin Student.",
      "en": "I am a student."
    },
    {
      "text": "Ich wohne ___ in Berlin.",
      "options": ["nicht", "nein", "kein"],
      "why": "nicht = not.",
      "en": "I don't live in Berlin."
    },
    {
      "text": "Sie ___ zwanzig Jahre alt.",
      "options": ["ist", "bist", "bin"],
      "why": "sie (she) → ist.",
      "en": "She is twenty years old."
    }
  ],
  "order": [3, 12, 13],
  "echt": [
    {
      "book": "Was sind Sie von Beruf?",
      "real": ["Was machst du so?", "Was machst du beruflich?"],
      "note": "Was sind Sie von Beruf? sounds like a form. Casually people ask Was machst du so? (job or studies)."
    },
    {
      "book": "Ich komme aus Berlin.",
      "real": ["Ich komm' aus Berlin."],
      "note": "In speech Germans drop the -e of the ich-form: ich komm', ich wohn', ich hab'. You'll hear it everywhere."
    },
    {
      "book": "zwei",
      "real": ["zwo"],
      "note": "On the phone and in announcements zwei often becomes zwo, so it can't be confused with drei."
    },
    {
      "book": "Ich arbeite bei Siemens.",
      "real": ["Ich bin bei Siemens."],
      "note": "Ich bin bei … = I work at … Short and very common."
    },
    {
      "book": "Das ist nicht gut.",
      "real": ["Dit is nich jut."],
      "note": "Berlin dialect: das → dit, ist → is, nicht → nich, g → j (gut → jut). Understand it, no need to speak it.",
      "regions": [
        ["Berlin", "Dit is nich jut."]
      ]
    },
    {
      "book": "Ich bin Student.",
      "real": ["Ich studier' Informatik."],
      "note": "Germans usually name the subject: Ich studier' Informatik / Medizin / Maschinenbau."
    }
  ],
  "picks": [
    {
      "situation": "At a bar a new friend asks what you do. Most natural answer?",
      "options": ["Ich studier' Informatik.", "Ich bin ein Student von Informatik.", "Ich mache Student."],
      "note": "Name the subject. Ein Student von … is English thinking."
    },
    {
      "situation": "On the phone you give the number 2-4-2. What will you most often hear a German say?",
      "options": ["zwo, vier, zwo", "two, four, two", "zweit, viert, zweit"],
      "note": "zwo avoids confusion with drei. zwei is also fine."
    },
    {
      "situation": "Your landlord asks: Was sind Sie von Beruf? Best answer:",
      "options": ["Ich bin Student.", "Ich bin ein Student.", "Läuft."],
      "note": "No article with jobs: Ich bin Student."
    },
    {
      "situation": "A Berliner at the Späti (corner shop) says: Dit is nich jut. They mean:",
      "options": ["That is not good.", "This is my dog.", "It's not June."],
      "note": "Berlin: dit = das, nich = nicht, jut = gut."
    },
    {
      "situation": "A colleague asks where you work. Short casual answer:",
      "options": ["Ich bin bei Zalando.", "Ich arbeite bei als Zalando.", "Ich bin Zalando."],
      "note": "Ich bin bei + company."
    }
  ],
  "roleplay": {
    "who": "Jonas",
    "scene": "The coffee kitchen of a Berlin tech company. Jonas, a developer, chats with the learner on a break.",
    "goal": "Talk about jobs and studies, age, where you work or study and where you live. Use some numbers. Use du."
  },
  "grammar": {
    "title": "All persons, als / bei / in, nicht",
    "parts": [
      {
        "h": "All persons (present tense)",
        "table": [
          ["", "wohnen", "arbeiten"],
          ["ich", "wohne", "arbeite"],
          ["du", "wohnst", "arbeitest"],
          ["er / sie / es", "wohnt", "arbeitet"],
          ["wir", "wohnen", "arbeiten"],
          ["ihr", "wohnt", "arbeitet"],
          ["sie / Sie", "wohnen", "arbeiten"]
        ],
        "note": "Stem ends in -t or -d (arbeit-, find-)? Add an e before -st and -t: du arbeitest, er arbeitet."
      },
      {
        "h": "als · bei · in",
        "table": [
          ["word", "used with", "example"],
          ["als", "a job", "Ich arbeite als Kellner."],
          ["bei", "a company or person", "Er arbeitet bei Siemens."],
          ["in", "a city or country", "Wir wohnen in Berlin."]
        ]
      },
      {
        "h": "Jobs: no article, -in for women",
        "p": "Ich bin Student. Never: ein Student.",
        "table": [
          ["man", "woman"],
          ["der Lehrer", "die Lehrerin"],
          ["der Student", "die Studentin"],
          ["der Arzt", "die Ärztin"]
        ]
      },
      {
        "h": "nicht",
        "p": "nicht = not. It goes after the verb (Ich arbeite nicht.) or right before the word it negates (Das ist nicht richtig.)."
      },
      {
        "h": "Numbers 0–20",
        "table": [
          ["0 null", "1 eins", "2 zwei", "3 drei"],
          ["4 vier", "5 fünf", "6 sechs", "7 sieben"],
          ["8 acht", "9 neun", "10 zehn", "11 elf"],
          ["12 zwölf", "13 dreizehn", "14 vierzehn", "15 fünfzehn"],
          ["16 sechzehn", "17 siebzehn", "18 achtzehn", "19 neunzehn"],
          ["20 zwanzig", "", "", ""]
        ],
        "noHeader": true,
        "note": "Watch out: sechzehn (not sechszehn), siebzehn (not siebenzehn)."
      }
    ]
  }
};

export default l2;
