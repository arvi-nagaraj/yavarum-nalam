// Draws a made-up prescription or lab report as a photo, with the given name on it.

import { chromium } from "@playwright/test";

const PAPER_SIZE = { width: 1000, height: 1400 };
const STYLE = `
  body { margin: 0; padding: 80px 90px; box-sizing: border-box; height: 1400px; position: relative;
    font: 25px/1.6 Arial, sans-serif; color: #1a1a1a; background: #f8f3e6 }
  h1 { font-size: 42px; margin: 0 } h2 { font-size: 40px; margin: 30px 0 15px }
  header, .patient { display: flex; justify-content: space-between }
  header { border-bottom: 4px solid #2b3a42; padding-bottom: 25px; margin-bottom: 25px }
  header div:last-child { text-align: right }
  li { margin-bottom: 25px } li b { font-size: 29px }
  table { width: 100%; border-collapse: collapse } th, td { text-align: left; padding: 14px 0;
    border-bottom: 1px solid #999 }
  footer { position: absolute; left: 90px; right: 90px; bottom: 60px; border-top: 1px solid #888;
    padding-top: 15px; font-size: 18px; text-align: center }`;

/** Gives one JPEG for each paper, in the same order. */
export async function drawPapers(papers) {
  const browser = await chromium.launch({ channel: "chrome" });

  try {
    const page = await browser.newPage({ viewport: PAPER_SIZE });
    const photos = [];

    for (const paper of papers) {
      await page.setContent(describePaper(paper));
      photos.push(await page.screenshot({ type: "jpeg", quality: 85 }));
    }

    return photos;
  } finally {
    await browser.close();
  }
}

function describePaper({ patientName, date, doctor, labName, medicines, results }) {
  const heading = doctor?.hospital ?? labName;
  const [year, month, day] = date.split("-");
  const body = medicines ? listMedicines(medicines) : listResults(results);

  return `<style>${STYLE}</style>
    <header>
      <div><h1>${escape(heading)}</h1>${escape(doctor?.address ?? "")}</div>
      <div><b>${escape(doctor?.name ?? "Laboratory report")}</b><br>${escape(doctor?.specialty ?? "")}</div>
    </header>
    <div class="patient"><span>Patient: ${escape(patientName)}</span>
      <span>Date: ${day}/${month}/${year}</span></div>
    ${body}
    <footer>MADE-UP PAPER FOR TESTING AN APP. NOT REAL. DO NOT USE.</footer>`;
}

function listMedicines(medicines) {
  const items = medicines.map((medicine) => {
    const details = [
      medicine.times_written,
      medicine.food && `${medicine.food} food`,
      medicine.used_on,
      medicine.days && `for ${medicine.days} days`,
      medicine.purpose && `for ${medicine.purpose}`,
    ];
    const name = [medicine.name, medicine.strength].filter(Boolean).join(" ");
    return `<li><b>${escape(name)}</b><br>${escape(details.filter(Boolean).join(", "))}</li>`;
  });

  return `<h2>Rx</h2><ol>${items.join("")}</ol>`;
}

function listResults(results) {
  const rows = results.map(
    ({ label, value_written: value, unit }) =>
      `<tr><td>${escape(label)}</td><td>${escape(value)}</td><td>${escape(unit ?? "")}</td></tr>`,
  );

  return `<h2>Results</h2><table><tr><th>Test</th><th>Result</th><th>Unit</th></tr>${rows.join("")}</table>`;
}

function escape(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
}
