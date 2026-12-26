// Words for family members, as spoken and as written in Tamil. Who "Amma" is depends on who speaks,
// so a word never decides who it is by itself. It gives a relation, which is looked up for the speaker.

type FamilyWord = {
  english: string[];
  /** A word that ends in a consonant is also listed without its dot, as before "க்கு". */
  tamil: string[];
  /** What the person can be to the speaker. "child" is used until someone says which. */
  relations: string[];
};

export const FAMILY_WORDS: FamilyWord[] = [
  { english: ["amma"], tamil: ["அம்மா"], relations: ["mother", "parent"] },
  { english: ["appa"], tamil: ["அப்பா"], relations: ["father", "parent"] },
  {
    english: ["paati", "patti", "paatti"],
    tamil: ["பாட்டி"],
    relations: ["grandmother", "grandparent"],
  },
  {
    english: ["thatha", "thaatha", "thaththa"],
    tamil: ["தாத்தா"],
    relations: ["grandfather", "grandparent"],
  },
  { english: ["ammamma"], tamil: ["அம்மம்மா"], relations: ["grandmother", "grandparent"] },
  { english: ["athai", "atthai"], tamil: ["அத்தை"], relations: [] },
  { english: ["maama", "mama"], tamil: ["மாமா"], relations: [] },
  { english: ["maami", "mami"], tamil: ["மாமி"], relations: [] },
  { english: ["chithi"], tamil: ["சித்தி"], relations: [] },
  { english: ["chithappa"], tamil: ["சித்தப்பா"], relations: [] },
  { english: ["periyamma"], tamil: ["பெரியம்மா"], relations: [] },
  { english: ["periyappa"], tamil: ["பெரியப்பா"], relations: [] },
  { english: ["anna"], tamil: ["அண்ணா"], relations: ["brother", "sibling"] },
  { english: ["akka"], tamil: ["அக்கா"], relations: ["sister", "sibling"] },
  { english: ["thambi"], tamil: ["தம்பி"], relations: ["brother", "sibling"] },
  { english: ["thangachi"], tamil: ["தங்கச்சி"], relations: ["sister", "sibling"] },
  { english: ["mother", "mom", "mum"], tamil: [], relations: ["mother", "parent"] },
  { english: ["father", "dad"], tamil: [], relations: ["father", "parent"] },
  { english: ["grandmother", "grandma"], tamil: [], relations: ["grandmother", "grandparent"] },
  { english: ["grandfather", "grandpa"], tamil: [], relations: ["grandfather", "grandparent"] },
  { english: ["son"], tamil: ["மகன்", "மகன"], relations: ["son", "child"] },
  { english: ["daughter"], tamil: ["மகள்", "மகள"], relations: ["daughter", "child"] },
  { english: ["husband"], tamil: ["கணவர்", "கணவர"], relations: ["husband", "spouse"] },
  { english: ["wife"], tamil: ["மனைவி"], relations: ["wife", "spouse"] },
  { english: ["brother"], tamil: [], relations: ["brother", "sibling"] },
  { english: ["sister"], tamil: [], relations: ["sister", "sibling"] },
  { english: ["grandson"], tamil: ["பேரன்", "பேரன"], relations: ["grandson", "grandchild"] },
  { english: ["granddaughter"], tamil: ["பேத்தி"], relations: ["granddaughter", "grandchild"] },
  {
    english: ["mother-in-law"],
    tamil: ["மாமியார்", "மாமியார"],
    relations: ["mother_in_law", "parent_in_law"],
  },
  {
    english: ["father-in-law"],
    tamil: ["மாமனார்", "மாமனார"],
    relations: ["father_in_law", "parent_in_law"],
  },
  {
    english: ["son-in-law"],
    tamil: ["மருமகன்", "மருமகன"],
    relations: ["son_in_law", "child_in_law"],
  },
  {
    english: ["daughter-in-law"],
    tamil: ["மருமகள்", "மருமகள"],
    relations: ["daughter_in_law", "child_in_law"],
  },
  { english: ["brother-in-law"], tamil: [], relations: ["brother_in_law", "sibling_in_law"] },
  { english: ["sister-in-law"], tamil: [], relations: ["sister_in_law", "sibling_in_law"] },
];
