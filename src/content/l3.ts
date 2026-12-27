/* L3 · Familie & Sprachen — aligned to Menschen A1.1. Original content. */
import type { Lektion } from "./types";

const l3: Omit<Lektion, "level" | "label"> = {
  "id": "L3",
  "line": "U3",
  "color": "#8c6dab",
  "title": "Familie & Sprachen",
  "topic": "Family, languages, yes / no / doch",
  "vocab": [
    ["die Familie", "the family"],
    ["die Mutter", "the mother"],
    ["der Vater", "the father"],
    ["die Eltern", "the parents"],
    ["der Bruder", "the brother"],
    ["die Schwester", "the sister"],
    ["die Geschwister", "the siblings"],
    ["der Sohn", "the son"],
    ["die Tochter", "the daughter"],
    ["die Oma", "the grandma"],
    ["der Opa", "the grandpa"],
    ["das Kind", "the child"],
    ["sprechen", "to speak"],
    ["die Sprache", "the language"],
    ["Englisch", "English"],
    ["Arabisch", "Arabic"],
    ["Spanisch", "Spanish"],
    ["verheiratet", "married"],
    ["ledig", "single"],
    ["auch", "also / too"],
    ["doch", "yes (contradicting)"],
    ["mein", "my"],
    ["dein", "your"]
  ],
  "sentences": [
    {
      "de": "Das ist meine Mutter.",
      "en": "This is my mother.",
      "alt": ["That is my mother.", "That's my mother.", "This is my mom.", "This is my mum."]
    },
    {
      "de": "Das ist mein Bruder.",
      "en": "This is my brother.",
      "alt": ["That is my brother.", "That's my brother."]
    },
    {
      "de": "Ist das dein Vater?",
      "en": "Is that your father?",
      "alt": ["Is this your father?", "Is that your dad?"]
    },
    {
      "de": "Hast du Geschwister?",
      "en": "Do you have siblings?",
      "alt": ["Do you have any siblings?", "Have you got siblings?"]
    },
    {
      "de": "Ich habe eine Schwester.",
      "en": "I have a sister.",
      "alt": ["I've got a sister."]
    },
    {
      "de": "Sprichst du Englisch?",
      "en": "Do you speak English?",
      "alt": []
    },
    {
      "de": "Ja, und ich spreche auch Spanisch.",
      "en": "Yes, and I also speak Spanish.",
      "alt": ["Yes, and I speak Spanish too.", "Yes, and I speak Spanish as well."]
    },
    {
      "de": "Er spricht sehr gut Deutsch.",
      "en": "He speaks German very well.",
      "alt": ["He speaks very good German."]
    },
    {
      "de": "Sprechen Sie Arabisch?",
      "en": "Do you speak Arabic?",
      "alt": []
    },
    {
      "de": "Bist du verheiratet?",
      "en": "Are you married?",
      "alt": []
    },
    {
      "de": "Nein, ich bin ledig.",
      "en": "No, I am single.",
      "alt": ["No, I'm single."]
    },
    {
      "de": "Doch, ich komme aus Berlin!",
      "en": "Yes I do, I come from Berlin!",
      "alt": ["Yes, I come from Berlin!", "Yes, I am from Berlin!", "Yes I do, I am from Berlin!"]
    },
    {
      "de": "Wie heißt deine Schwester?",
      "en": "What is your sister's name?",
      "alt": ["What's your sister's name?", "What is your sister called?"]
    },
    {
      "de": "Meine Eltern wohnen in Hamburg.",
      "en": "My parents live in Hamburg.",
      "alt": []
    }
  ],
  "gaps": [
    {
      "text": "Das ist ___ Vater.",
      "options": ["mein", "meine", "meinen"],
      "why": "der Vater → mein (no ending).",
      "en": "This is my father."
    },
    {
      "text": "Das ist ___ Schwester.",
      "options": ["meine", "mein", "meiner"],
      "why": "die Schwester → meine (add -e).",
      "en": "This is my sister."
    },
    {
      "text": "Ist das ___ Bruder?",
      "options": ["dein", "deine", "deinen"],
      "why": "der Bruder → dein.",
      "en": "Is that your brother?"
    },
    {
      "text": "Wie heißt ___ Mutter?",
      "options": ["deine", "dein", "deines"],
      "why": "die Mutter → deine.",
      "en": "What is your mother's name?"
    },
    {
      "text": "Das sind ___ Eltern.",
      "options": ["meine", "mein", "meinen"],
      "why": "Plural → meine.",
      "en": "These are my parents."
    },
    {
      "text": "Du ___ gut Englisch.",
      "options": ["sprichst", "sprechst", "sprecht"],
      "why": "sprechen changes e → i with du and er/sie: du sprichst.",
      "en": "You speak English well."
    },
    {
      "text": "Er ___ Spanisch.",
      "options": ["spricht", "sprecht", "sprechen"],
      "why": "er / sie → spricht.",
      "en": "He speaks Spanish."
    },
    {
      "text": "Wir ___ Deutsch.",
      "options": ["sprechen", "sprichen", "spricht"],
      "why": "wir → no vowel change: wir sprechen.",
      "en": "We speak German."
    },
    {
      "text": "Bist du nicht Tom? – ___, ich bin Tom!",
      "options": ["Doch", "Ja", "Nein"],
      "why": "Contradicting a negative question → Doch.",
      "en": "Aren't you Tom? – Yes, I am Tom!"
    },
    {
      "text": "Bist du Tom? – ___, ich bin Tom.",
      "options": ["Ja", "Doch", "Nein"],
      "why": "A normal yes/no question → Ja.",
      "en": "Are you Tom? – Yes, I am Tom."
    },
    {
      "text": "___ du Geschwister?",
      "options": ["Hast", "Habe", "Hat"],
      "why": "haben: du hast.",
      "en": "Do you have siblings?"
    },
    {
      "text": "___ Sie Englisch?",
      "options": ["Sprechen", "Sprichst", "Spricht"],
      "why": "Yes/no question: the verb comes first. Sie → sprechen.",
      "en": "Do you speak English?"
    }
  ],
  "order": [2, 5, 9],
  "echt": [
    {
      "book": "meine Mutter, mein Vater",
      "real": ["meine Mama, mein Papa"],
      "note": "Adults say Mama and Papa all the time when they talk about their parents."
    },
    {
      "book": "die Großmutter, der Großvater",
      "real": ["die Oma, der Opa"],
      "note": "Großmutter is for forms and documents. In real life it's Oma and Opa."
    },
    {
      "book": "Ich habe einen Bruder.",
      "real": ["Ich hab 'nen Bruder."],
      "note": "Speech squeezes words: habe → hab', einen → 'nen. (einen comes in Lektion 6.)"
    },
    {
      "book": "Ja.",
      "real": ["Genau.", "Klar.", "Jo."],
      "note": "Genau (exactly) is everywhere: it means yes, right, agreed."
    },
    {
      "book": "Sprechen Sie Englisch?",
      "real": ["Können wir Deutsch sprechen? Ich lerne Deutsch."],
      "note": "Berliners switch to English fast. Ask them to stay in German. Most people happily do."
    },
    {
      "book": "Doch.",
      "real": ["Doch, doch!"],
      "note": "Doch is used all the time to contradict: Das stimmt nicht! – Doch!"
    }
  ],
  "picks": [
    {
      "situation": "A Berliner hears your accent and switches to English. You want to practise. Say:",
      "options": ["Können wir Deutsch sprechen? Ich lerne Deutsch.", "Sprechen Sie Englisch?", "Auf Wiedersehen!"],
      "note": "People are usually happy to help when you ask."
    },
    {
      "situation": "Showing a friend a photo of your grandma:",
      "options": ["Das ist meine Oma.", "Das ist mein Oma.", "Das ist meine Großmutter, Ihnen."],
      "note": "die Oma → meine Oma."
    },
    {
      "situation": "A friend says: Du sprichst kein Deutsch, oder? (oder? = right?) You do speak a bit. Answer:",
      "options": ["Doch, ein bisschen!", "Ja, ein bisschen!", "Nein, ein bisschen!"],
      "note": "Contradicting a negative statement = Doch. ein bisschen = a little."
    },
    {
      "situation": "Your friend says: Wir treffen uns um acht, ok? (We meet at eight, ok?) Most German yes:",
      "options": ["Genau, um acht.", "Doch, um acht.", "Nein, ja."],
      "note": "Genau = yes, exactly. Doch only contradicts something negative."
    },
    {
      "situation": "Talking about your dad casually:",
      "options": ["Mein Papa wohnt in Hamburg.", "Meine Papa wohnt in Hamburg.", "Mein Papa wohnst in Hamburg."],
      "note": "der Papa → mein Papa, and er → wohnt."
    }
  ],
  "roleplay": {
    "who": "Paul",
    "scene": "In the break of the German course, Paul (a classmate) sees family photos on the learner's phone.",
    "goal": "Ask and answer: who is that, names, siblings, married or single, which languages you speak. Use du."
  },
  "grammar": {
    "title": "mein / dein, sprechen, ja / nein / doch",
    "parts": [
      {
        "h": "mein / dein",
        "table": [
          ["", "my", "your (du)"],
          ["der Vater", "mein Vater", "dein Vater"],
          ["das Kind", "mein Kind", "dein Kind"],
          ["die Mutter", "meine Mutter", "deine Mutter"],
          ["die Eltern (plural)", "meine Eltern", "deine Eltern"]
        ],
        "note": "Rule of thumb: die and plural → add -e."
      },
      {
        "h": "Vowel change: sprechen",
        "table": [
          ["ich", "spreche"],
          ["du", "sprichst"],
          ["er / sie", "spricht"],
          ["wir", "sprechen"],
          ["ihr", "sprecht"],
          ["sie / Sie", "sprechen"]
        ],
        "noHeader": true,
        "note": "Only du and er/sie/es change e → i. You'll see it again: essen (du isst), lesen (du liest)."
      },
      {
        "h": "haben = to have",
        "table": [
          ["ich", "habe"],
          ["du", "hast"],
          ["er / sie", "hat"],
          ["wir", "haben"],
          ["ihr", "habt"],
          ["sie / Sie", "haben"]
        ],
        "noHeader": true
      },
      {
        "h": "Yes/no question: verb in position 1",
        "p": "W-question: verb in position 2. Yes/no question: the verb comes first.",
        "order": [
          ["Sprichst", "du", "Englisch?"],
          ["Bist", "du", "verheiratet?"]
        ]
      },
      {
        "h": "ja · nein · doch",
        "p": "doch = yes, when you contradict a negative question or statement.",
        "table": [
          ["question", "answer"],
          ["Sprichst du Deutsch?", "Ja. / Nein."],
          ["Sprichst du kein Deutsch?", "Doch! (yes, I do)"]
        ]
      }
    ]
  }
};

export default l3;
