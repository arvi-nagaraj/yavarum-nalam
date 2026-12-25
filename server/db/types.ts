// The shapes of the records, whether they come from the database or a stand-in.

export type Person = {
  name: string;
  fullName: string;
  role: string;
  state?: string;
  callsThem?: Record<string, string | undefined>;
};

export type Medicine = {
  name: string;
  strength: string;
  times: ("morning" | "noon" | "evening" | "night" | "as_needed")[];
  food: string | null;
  doctor: string;
  prescriptionDate: string;
  purpose: string | null;
  purposeConfirmed: boolean;
  onLatestPrescription: boolean;
};
