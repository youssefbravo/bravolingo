/* L1 · Hallo! Wer bist du? — aligned to Menschen A1.1. Original content. */
import type { Lektion } from "./types";

const l1: Omit<Lektion, "level" | "label"> = {
  "id": "L1",
  "line": "U1",
  "color": "#55a630",
  "title": "Hallo! Wer bist du?",
  "topic": "Greeting, names, where you're from",
  "vocab": [
    ["Hallo", "hello"],
    ["Guten Morgen", "good morning"],
    ["Guten Tag", "good day"],
    ["Guten Abend", "good evening"],
    ["Gute Nacht", "good night"],
    ["Tschüss", "bye"],
    ["Auf Wiedersehen", "goodbye (formal)"],
    ["danke", "thank you"],
    ["bitte", "please"],
    ["ja", "yes"],
    ["nein", "no"],
    ["gut", "good"],
    ["heißen", "to be called"],
    ["kommen", "to come"],
    ["wohnen", "to live (somewhere)"],
    ["wer", "who"],
    ["wie", "how"],
    ["woher", "where from"],
    ["wo", "where"],
    ["Deutschland", "Germany"],
    ["Österreich", "Austria"],
    ["die Schweiz", "Switzerland"],
    ["Spanien", "Spain"],
    ["die Türkei", "Turkey"],
    ["Ägypten", "Egypt"]
  ],
  "sentences": [
    {
      "de": "Hallo, ich heiße Anna.",
      "en": "Hello, my name is Anna.",
      "alt": ["Hi, my name is Anna.", "Hello, I am called Anna.", "Hello, I'm Anna."]
    },
    {
      "de": "Wie heißt du?",
      "en": "What is your name?",
      "alt": ["What's your name?", "What are you called?"]
    },
    {
      "de": "Wie heißen Sie?",
      "en": "What is your name?",
      "alt": ["What's your name?", "What are you called?"]
    },
    {
      "de": "Ich bin Tom.",
      "en": "I am Tom.",
      "alt": ["I'm Tom."]
    },
    {
      "de": "Woher kommst du?",
      "en": "Where are you from?",
      "alt": ["Where do you come from?"]
    },
    {
      "de": "Ich komme aus Deutschland.",
      "en": "I come from Germany.",
      "alt": ["I am from Germany.", "I'm from Germany."]
    },
    {
      "de": "Woher kommen Sie?",
      "en": "Where do you come from?",
      "alt": ["Where are you from?"]
    },
    {
      "de": "Ich wohne in Berlin.",
      "en": "I live in Berlin.",
      "alt": []
    },
    {
      "de": "Wo wohnst du?",
      "en": "Where do you live?",
      "alt": []
    },
    {
      "de": "Wie geht's?",
      "en": "How are you?",
      "alt": ["How is it going?", "How's it going?"]
    },
    {
      "de": "Gut, danke. Und dir?",
      "en": "Good, thanks. And you?",
      "alt": ["Fine, thanks. And you?", "Good, thank you. And you?"]
    },
    {
      "de": "Wer ist das?",
      "en": "Who is that?",
      "alt": ["Who is this?", "Who's that?"]
    },
    {
      "de": "Das ist Maria.",
      "en": "That is Maria.",
      "alt": ["This is Maria.", "That's Maria."]
    },
    {
      "de": "Sie kommt aus Spanien.",
      "en": "She comes from Spain.",
      "alt": ["She is from Spain.", "She's from Spain."]
    },
    {
      "de": "Tschüss, bis morgen!",
      "en": "Bye, see you tomorrow!",
      "alt": ["Bye, until tomorrow!"]
    }
  ],
  "gaps": [
    {
      "text": "Ich ___ Anna.",
      "options": ["heiße", "heißt", "heißen"],
      "why": "ich → ending -e: ich heiße.",
      "en": "My name is Anna."
    },
    {
      "text": "Wie ___ du?",
      "options": ["heißt", "heiße", "heißen"],
      "why": "du → ending -st, but heiß- already ends in ß, so just -t: du heißt.",
      "en": "What is your name?"
    },
    {
      "text": "Woher ___ Sie?",
      "options": ["kommen", "kommst", "komme"],
      "why": "Sie (formal) → ending -en: Sie kommen.",
      "en": "Where are you from?"
    },
    {
      "text": "Ich ___ aus Spanien.",
      "options": ["komme", "kommst", "kommt"],
      "why": "ich → -e: ich komme.",
      "en": "I come from Spain."
    },
    {
      "text": "Du ___ in Berlin.",
      "options": ["wohnst", "wohne", "wohnen"],
      "why": "du → -st: du wohnst.",
      "en": "You live in Berlin."
    },
    {
      "text": "Ich ___ Tom.",
      "options": ["bin", "bist", "sind"],
      "why": "sein is irregular: ich bin, du bist, Sie sind.",
      "en": "I am Tom."
    },
    {
      "text": "___ Sie Frau Müller?",
      "options": ["Sind", "Bist", "Bin"],
      "why": "Sie (formal) → sind.",
      "en": "Are you Ms Müller?"
    },
    {
      "text": "___ bist du?",
      "options": ["Wer", "Woher", "Wo"],
      "why": "wer = who.",
      "en": "Who are you?"
    },
    {
      "text": "___ kommst du? – Aus Italien.",
      "options": ["Woher", "Wie", "Wer"],
      "why": "woher = where from. The answer starts with aus.",
      "en": "Where are you from? – From Italy."
    },
    {
      "text": "___ geht's? – Gut, danke.",
      "options": ["Wie", "Wer", "Woher"],
      "why": "wie = how.",
      "en": "How are you? – Good, thanks."
    }
  ],
  "order": [5, 4, 7],
  "echt": [
    {
      "book": "Guten Tag!",
      "real": ["Hallo!", "Hi!"],
      "note": "Guten Tag is for shops, offices and strangers. With people your age everyone says Hallo or Hi.",
      "regions": [
        ["North Germany", "Moin! (at any time of day)"],
        ["Bavaria & Austria", "Servus! / Grüß Gott!"],
        ["Berlin", "Na? (means: hey, what's up?)"]
      ]
    },
    {
      "book": "Wie geht es Ihnen?",
      "real": ["Wie geht's?", "Na, alles gut?"],
      "note": "Wie geht es Ihnen? is the polite form. Friends say Wie geht's? or Alles gut?"
    },
    {
      "book": "Gut, danke. Und Ihnen?",
      "real": ["Passt.", "Läuft.", "Geht so."],
      "note": "Passt = all fine. Läuft = going well (casual). Geht so = so-so. Germans often answer honestly instead of always saying gut."
    },
    {
      "book": "Auf Wiedersehen!",
      "real": ["Tschüss!", "Ciao!", "Bis dann!"],
      "note": "Auf Wiedersehen is formal. Leaving a shop you'll hear Schönen Tag noch! (have a nice day)."
    },
    {
      "book": "Ich heiße Anna.",
      "real": ["Ich bin Anna."],
      "note": "Both are correct. Casual introductions mostly use Ich bin …"
    },
    {
      "book": "Woher kommen Sie?",
      "real": ["Wo kommst du her?"],
      "note": "In speech, woher often splits into Wo … her? Same meaning."
    }
  ],
  "picks": [
    {
      "situation": "WG party (WG = shared flat) in Berlin. Someone your age walks up. Most natural opener?",
      "options": ["Hi, ich bin Tom.", "Guten Tag, mein Name ist Tom.", "Gute Nacht, ich bin Tom."],
      "note": "At a party short and casual wins. Mein Name ist … sounds like a business meeting."
    },
    {
      "situation": "You walk into a bakery at 9 in the morning. What do you say?",
      "options": ["Guten Morgen!", "Gute Nacht!", "Tschüss!"],
      "note": "Guten Morgen (or just Morgen!) until about 11. Shops are where the Guten … greetings are still normal."
    },
    {
      "situation": "Your professor asks how you are. You answer and ask back.",
      "options": ["Gut, danke. Und Ihnen?", "Läuft. Und dir?", "Na?"],
      "note": "Professor = Sie, so it's Und Ihnen?, not Und dir?"
    },
    {
      "situation": "A Berlin friend texts you just: Na?",
      "options": ["Na? Alles gut bei dir?", "Auf Wiedersehen!", "Guten Abend, Herr Müller."],
      "note": "Na? is a Berlin hello. Answer with Na? or Alles gut?"
    },
    {
      "situation": "You pay in a café. The waiter says: Schönen Tag noch! You reply:",
      "options": ["Danke, Ihnen auch!", "Gute Nacht!", "Ich heiße Tom."],
      "note": "Danke, Ihnen auch! (or Danke, gleichfalls!) = thanks, you too."
    }
  ],
  "roleplay": {
    "who": "Lena",
    "scene": "A WG party (shared-flat party) in Berlin-Neukölln. Lena, 24, from Hamburg, starts talking to the learner.",
    "goal": "Swap names, ask where each other is from and where you live in Berlin, ask how it's going. Use du."
  },
  "grammar": {
    "title": "Verbs, sein and W-questions",
    "parts": [
      {
        "h": "Verb endings (present tense)",
        "p": "Take the stem (komm-) and add the ending for the person.",
        "table": [
          ["", "kommen", "wohnen", "heißen"],
          ["ich", "komme", "wohne", "heiße"],
          ["du", "kommst", "wohnst", "heißt"],
          ["er / sie", "kommt", "wohnt", "heißt"],
          ["Sie (formal)", "kommen", "wohnen", "heißen"]
        ],
        "note": "heißen + du = heißt. The ß already makes the s sound."
      },
      {
        "h": "sein = to be (irregular)",
        "table": [
          ["ich", "bin"],
          ["du", "bist"],
          ["er / sie", "ist"],
          ["Sie", "sind"]
        ],
        "noHeader": true
      },
      {
        "h": "The verb is always in position 2",
        "p": "Slot 1 can be the subject, a W-word or something else. The verb stays in slot 2.",
        "order": [
          ["Ich", "komme", "aus Spanien."],
          ["Woher", "kommst", "du?"],
          ["In Berlin", "wohne", "ich."]
        ]
      },
      {
        "h": "W-questions",
        "table": [
          ["W-word", "means", "example"],
          ["wer?", "who?", "Wer ist das?"],
          ["wie?", "how?", "Wie heißt du?"],
          ["woher?", "where from?", "Woher kommst du?"],
          ["wo?", "where?", "Wo wohnst du?"]
        ]
      },
      {
        "h": "du or Sie?",
        "p": "du: friends, family, kids, other students. Sie: strangers, shops, officials, professors, your boss (until they offer du). In Berlin, people under 30 say du to each other almost always."
      }
    ]
  }
};

export default l1;
