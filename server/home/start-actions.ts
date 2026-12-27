"use server";

import { redirect } from "next/navigation";
import { getFamily } from "@/server/family/get-family";
import { forgetChoice, rememberChoice } from "@/server/home/start-choices";

export async function closeStartList() {
  const family = await getFamily();

  if (family) {
    await rememberChoice("closed", family.me.id);
  }
}

export async function reopenStartList() {
  await forgetChoice("closed");
  redirect("/home");
}
