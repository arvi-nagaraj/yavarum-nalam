// One time limit for a job that asks Sarvam several times, so that retries can't add up to minutes.

import { AsyncLocalStorage } from "node:async_hooks";

const endOfJob = new AsyncLocalStorage<number>();

/** Every call to Sarvam inside `work` shares this time. A limit inside another only shortens it. */
export function limitTime<Result>(milliseconds: number, work: () => Promise<Result>) {
  return endOfJob.run(Date.now() + Math.min(milliseconds, getTimeLeft()), work);
}

/** Infinity outside a limited job. */
export function getTimeLeft() {
  return (endOfJob.getStore() ?? Infinity) - Date.now();
}
