// Emergency numbers by state, never written by a model. Sources read on December 24, 2026.
// The 104 health lines for Tamil Nadu and Karnataka are left out until someone confirms them.

type EmergencyNumber = {
  service: "anyEmergency" | "ambulance" | "healthAdvice";
  phoneNumber: string;
  source: string;
};

const ANY_EMERGENCY: EmergencyNumber = {
  service: "anyEmergency",
  phoneNumber: "112",
  source: "https://india.gov.in/directory/helpline",
};

const EMERGENCY_STATES: Record<string, { name: string; numbers: EmergencyNumber[] }> = {
  TN: {
    name: "Tamil Nadu",
    numbers: [
      ANY_EMERGENCY,
      {
        service: "ambulance",
        phoneNumber: "108",
        source: "https://citizenmatters.in/?p=20196",
      },
    ],
  },
  KL: {
    name: "Kerala",
    numbers: [
      ANY_EMERGENCY,
      {
        service: "ambulance",
        phoneNumber: "108",
        source: "https://ernakulam.nic.in/helpline/",
      },
      {
        service: "healthAdvice",
        phoneNumber: "1056",
        source: "https://ernakulam.nic.in/helpline/",
      },
    ],
  },
  KA: {
    name: "Karnataka",
    numbers: [
      ANY_EMERGENCY,
      {
        service: "ambulance",
        phoneNumber: "108",
        source:
          "https://www.deccanherald.com/content/334259/government-launch-helpline-emergency-medical.html",
      },
    ],
  },
};

/** The states whose own numbers are known. */
export const LISTED_STATES = Object.entries(EMERGENCY_STATES).map(([code, { name }]) => ({
  code,
  name,
}));

/** An unknown state gets only 112, which works everywhere. */
export function findEmergencyNumbers(stateCode: string | undefined) {
  const state = stateCode ? EMERGENCY_STATES[stateCode] : undefined;

  return {
    stateName: state?.name ?? null,
    numbers: state?.numbers ?? [ANY_EMERGENCY],
  };
}
