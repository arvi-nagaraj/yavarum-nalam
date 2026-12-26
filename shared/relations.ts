// What one person can be to another, for the list on the screen and the form Sarvam fills in.
// The database also accepts words such as "child", which it uses until someone says which.

export const RELATIONS = [
  "mother",
  "father",
  "grandmother",
  "grandfather",
  "wife",
  "husband",
  "daughter",
  "son",
  "sister",
  "brother",
  "granddaughter",
  "grandson",
  "aunt",
  "uncle",
  "niece",
  "nephew",
  "mother_in_law",
  "father_in_law",
  "daughter_in_law",
  "son_in_law",
  "sister_in_law",
  "brother_in_law",
] as const;

export type Relation = (typeof RELATIONS)[number];
