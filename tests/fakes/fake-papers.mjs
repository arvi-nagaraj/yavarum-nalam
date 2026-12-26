// A stand-in for Sarvam Document AI. It answers with the expected values in tests/data, so it says
// nothing about the real model. A test chooses the paper by putting its name inside a small PDF:
// "fake-paper: printed-1-paati-october 2026-12-01". Every photo is the December prescription.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { buffer } from "node:stream/consumers";

const papers = JSON.parse(readFileSync(new URL("../data/papers.json", import.meta.url), "utf8"));
const PHOTO = { id: "printed-2-paati-december", date: null };
const HARD_TO_READ = 0.4;
const EASY_TO_READ = 0.99;

const jobs = new Map();

export async function answerPaperRequest(request, response) {
  const [jobId, step] = request.url.split("/").slice(-2);

  if (request.method === "POST") {
    const form = await new Response(await buffer(request), {
      headers: { "Content-Type": request.headers["content-type"] },
    }).formData();
    const newJobId = randomUUID();
    jobs.set(newJobId, { ...(await choosePaper(form.get("file"))), checks: 0 });
    sendJson(response, { job_id: newJobId, status: "queued" });
    return;
  }

  const job = jobs.get(jobId);

  if (step === "results") {
    sendJson(response, createReply(job));
    return;
  }

  job.checks += 1;
  const isFailed = job.id === "unreadable";
  // The first check still waits, as the real one does.
  const status = job.checks === 1 ? "processing" : isFailed ? "failed" : "completed";
  sendJson(response, { job_id: jobId, status });
}

async function choosePaper(file) {
  const match = /fake-paper: (\S+) (\S+)/.exec(await file.text());

  return match ? { id: match[1], date: match[2] } : PHOTO;
}

function createReply({ id, date }) {
  const { expected } = papers.find((paper) => paper.id === id);
  const result = {
    paper_type: expected.paperType,
    patient_name: expected.patientName,
    date: date ? date.split("-").reverse().join("/") : expected.dateWritten,
    // The real one gives a report's lab as the hospital.
    doctor: expected.doctor ?? { name: expected.askedForBy, hospital: expected.labName },
    next_visit: expected.nextVisit ?? null,
    medicines: (expected.medicines ?? []).map((medicine) => ({
      name: medicine.name,
      strength: medicine.strength,
      times: medicine.timesWritten,
      food: medicine.food && `${medicine.food} food`,
      days: medicine.daysWritten,
      purpose: medicine.purpose,
    })),
    results: (expected.results ?? []).map(({ test, value, unit }) => ({
      test,
      value: `${value}`,
      unit,
    })),
  };

  return { result, annotations: addConfidence(result, expected) };
}

function addConfidence(result, expected) {
  const confidence = { confidence: EASY_TO_READ };
  const addToAll = (fields, value = confidence) =>
    Object.fromEntries(Object.keys(fields ?? {}).map((key) => [key, value]));

  return {
    ...addToAll(result),
    doctor: addToAll(result.doctor),
    medicines: result.medicines.map((medicine, row) =>
      addToAll(
        medicine,
        expected.medicines[row].needsCheck ? { confidence: HARD_TO_READ } : confidence,
      ),
    ),
    results: result.results.map((labResult) => addToAll(labResult)),
  };
}

function sendJson(response, body) {
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}
