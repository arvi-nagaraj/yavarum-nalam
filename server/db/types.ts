// The shapes of the records, whether they come from the database or a stand-in.

export type Person = {
  name: string;
  fullName: string;
  role: string;
  state?: string;
  callsThem?: Record<string, string | undefined>;
  /** What each person is to this one, by name: { Paati: "mother" }. The other side has its own. */
  relations?: Record<string, string | undefined>;
};

export type TimeOfDay = "morning" | "noon" | "evening" | "night" | "as_needed";

export type Medicine = {
  name: string;
  strength: string;
  times: TimeOfDay[];
  food: string | null;
  doctor: string;
  prescriptionDate: string;
  purpose: string | null;
  purposeConfirmed: boolean;
  onLatestPrescription: boolean;
};
