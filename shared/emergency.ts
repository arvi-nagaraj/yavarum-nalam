// Emergency numbers by state, never written by a model. Every one was read on a government website
// on December 26, 2026. docs/emergency-numbers.md has the proof, and a test compares the two.
// A state without a verified ambulance number is left out, so it shows only 112.

type EmergencyNumber = {
  service: "anyEmergency" | "ambulance" | "healthAdvice";
  phoneNumber: string;
  source: string;
};

type EmergencyState = {
  name: string;
  /** One number only, so nobody has to choose. 102 is often just a ride home for new mothers. */
  ambulance: { phoneNumber: string; source: string };
  healthAdvice?: { phoneNumber: string; source: string };
};

const ANY_EMERGENCY: EmergencyNumber = {
  service: "anyEmergency",
  phoneNumber: "112",
  source: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2039866",
};

const EMERGENCY_STATES: Record<string, EmergencyState> = {
  AN: {
    name: "Andaman and Nicobar Islands",
    ambulance: { phoneNumber: "102", source: "https://dhs.andamannicobar.gov.in/" },
  },
  AP: {
    name: "Andhra Pradesh",
    ambulance: { phoneNumber: "108", source: "https://clinozen.ap.gov.in/" },
  },
  AR: {
    name: "Arunachal Pradesh",
    ambulance: { phoneNumber: "102", source: "https://health.arunachal.gov.in/as.php" },
  },
  AS: {
    name: "Assam",
    ambulance: {
      phoneNumber: "108",
      source: "https://hfw.assam.gov.in/information-and-services/108-mrityunjoy",
    },
    healthAdvice: {
      phoneNumber: "104",
      source: "https://hfw.assam.gov.in/information-and-services/sarathi-104",
    },
  },
  BR: {
    name: "Bihar",
    ambulance: {
      phoneNumber: "102",
      source: "https://shs.bihar.gov.in/nhm-programme-details?id=OA%3D%3D&page=referral-transport",
    },
  },
  CH: {
    name: "Chandigarh",
    ambulance: { phoneNumber: "108", source: "https://chandigarh.gov.in/public/" },
  },
  DH: {
    name: "Dadra and Nagar Haveli and Daman and Diu",
    ambulance: { phoneNumber: "108", source: "https://ddd.gov.in/helpline/" },
  },
  DL: { name: "Delhi", ambulance: { phoneNumber: "102", source: "https://cats.delhi.gov.in/" } },
  GA: { name: "Goa", ambulance: { phoneNumber: "108", source: "https://www.goa.gov.in/" } },
  HR: {
    name: "Haryana",
    ambulance: {
      phoneNumber: "108",
      source: "https://haryana.gov.in/helpline/emergency-helpline/",
    },
  },
  HP: {
    name: "Himachal Pradesh",
    ambulance: { phoneNumber: "108", source: "https://nhm.hp.gov.in/health-transport" },
  },
  JH: { name: "Jharkhand", ambulance: { phoneNumber: "108", source: "https://bokaro.nic.in/" } },
  KA: {
    name: "Karnataka",
    ambulance: { phoneNumber: "108", source: "https://karnataka.gov.in/new-page/health/en" },
    healthAdvice: { phoneNumber: "104", source: "https://karnataka.gov.in/new-page/health/en" },
  },
  KL: {
    name: "Kerala",
    ambulance: {
      phoneNumber: "108",
      source: "https://kmscl.kerala.gov.in/KMSCL/index.php/ckmscl/menucontentview/50",
    },
    healthAdvice: { phoneNumber: "1056", source: "https://dhs.kerala.gov.in/en/dhs/" },
  },
  // Kargil district lists a different number, so the name says where this one is confirmed.
  LA: {
    name: "Ladakh, Leh district",
    ambulance: { phoneNumber: "108", source: "https://leh.nic.in/district-helpline/ambulance/" },
  },
  MP: {
    name: "Madhya Pradesh",
    ambulance: {
      phoneNumber: "108",
      source: "https://www.nhmmp.gov.in/HC_SanjeevaniExp_Background.aspx",
    },
  },
  MH: {
    name: "Maharashtra",
    ambulance: {
      phoneNumber: "108",
      source:
        "https://nhm.maharashtra.gov.in/en/scheme/maharashtra-emergency-medical-services-mems/",
    },
    healthAdvice: { phoneNumber: "104", source: "https://phd.maharashtra.gov.in/en/helpline/" },
  },
  ML: {
    name: "Meghalaya",
    ambulance: { phoneNumber: "108", source: "https://nhmmeghalaya.nic.in/" },
  },
  MZ: {
    name: "Mizoram",
    ambulance: {
      phoneNumber: "102",
      source: "https://health.mizoram.gov.in/page/national-ambulance-service-nas1657172023",
    },
  },
  OD: {
    name: "Odisha",
    ambulance: { phoneNumber: "108", source: "https://nhmodisha.gov.in/108_services/" },
    healthAdvice: { phoneNumber: "104", source: "https://nhmodisha.gov.in/104_services/" },
  },
  PY: {
    name: "Puducherry",
    ambulance: { phoneNumber: "108", source: "https://puducherry-dt.gov.in/helpline/" },
  },
  PB: {
    name: "Punjab",
    ambulance: { phoneNumber: "108", source: "https://phsc.punjab.gov.in/en/emergency" },
    healthAdvice: { phoneNumber: "104", source: "https://phsc.punjab.gov.in/en/contact-us" },
  },
  RJ: {
    name: "Rajasthan",
    ambulance: { phoneNumber: "108", source: "https://rajswasthya.rajasthan.gov.in/nhmpro.php" },
  },
  TN: {
    name: "Tamil Nadu",
    ambulance: {
      phoneNumber: "108",
      source: "https://cms.tn.gov.in/cms_migrated/document/docfiles/hfw_e_cc_2025_26.pdf",
    },
    healthAdvice: {
      phoneNumber: "104",
      source: "https://cms.tn.gov.in/cms_migrated/document/docfiles/hfw_e_cc_2025_26.pdf",
    },
  },
  TG: {
    name: "Telangana",
    ambulance: {
      phoneNumber: "108",
      source: "https://www.telangana.gov.in/contacts/emergency-contacts/",
    },
  },
  TR: { name: "Tripura", ambulance: { phoneNumber: "102", source: "https://tripura.gov.in/" } },
  UP: {
    name: "Uttar Pradesh",
    ambulance: { phoneNumber: "108", source: "https://up.gov.in/en/page/emergency-services" },
  },
  UK: {
    name: "Uttarakhand",
    ambulance: { phoneNumber: "108", source: "https://nhm.uk.gov.in/service/108-emergency/" },
    healthAdvice: {
      phoneNumber: "104",
      source: "https://nhm.uk.gov.in/service/104-health-helpline-uttarakhand/",
    },
  },
};

/** By code, for the language files. */
export const EMERGENCY_STATE_NAMES = Object.fromEntries(
  Object.entries(EMERGENCY_STATES).map(([code, { name }]) => [code, name]),
);

/** The states whose own numbers are verified. */
export const LISTED_STATES = Object.entries(EMERGENCY_STATES).map(([code, { name }]) => ({
  code,
  name,
}));

/** Any other state gets only 112, which works everywhere. */
export function findEmergencyNumbers(stateCode: string | undefined) {
  const state = stateCode ? EMERGENCY_STATES[stateCode] : undefined;

  if (!state) {
    return { hasOwnNumbers: false, numbers: [ANY_EMERGENCY] };
  }

  const numbers: EmergencyNumber[] = [ANY_EMERGENCY, { service: "ambulance", ...state.ambulance }];

  if (state.healthAdvice) {
    numbers.push({ service: "healthAdvice", ...state.healthAdvice });
  }

  return { hasOwnNumbers: true, numbers };
}
