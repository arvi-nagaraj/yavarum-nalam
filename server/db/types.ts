// A person, in the shape that finds who a sentence is about.

export type Person = {
  name: string;
  /** Empty when nobody has given it yet. */
  fullName: string;
  role: string;
  state?: string;
  callsThem?: Record<string, string | undefined>;
  /** What each person is to this one, by name: { Paati: "mother" }. The other side has its own. */
  relations?: Record<string, string | undefined>;
};
