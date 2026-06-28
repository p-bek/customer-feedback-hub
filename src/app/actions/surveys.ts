"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { surveys, questions, type SurveyType } from "@/db/schema";
import { newId } from "@/lib/ids";
import { requireCapability } from "@/lib/auth";

const TYPES: SurveyType[] = ["nps", "csat", "custom"];

export type SurveyState = { error?: string };

export async function createSurvey(
  _prev: SurveyState,
  formData: FormData,
): Promise<SurveyState> {
  const user = await requireCapability("manage_surveys");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const typeRaw = String(formData.get("type") ?? "nps");
  const type = (TYPES.includes(typeRaw as SurveyType) ? typeRaw : "nps") as SurveyType;
  if (!name) return { error: "Survey name is required." };

  const surveyId = newId("sv");
  db.insert(surveys)
    .values({ id: surveyId, orgId: user.orgId, name, description, type, status: "draft" })
    .run();

  // Seed default questions based on type.
  const scorePrompt =
    type === "csat"
      ? "How satisfied were you with your experience?"
      : "How likely are you to recommend us to a friend or colleague?";
  const scoreType = type === "csat" ? "csat" : "nps";
  db.insert(questions)
    .values([
      {
        id: newId("q"),
        surveyId,
        prompt: scorePrompt,
        type: scoreType,
        required: true,
        order: 0,
      },
      {
        id: newId("q"),
        surveyId,
        prompt: "Tell us more about your experience",
        type: "text",
        required: false,
        order: 1,
      },
    ])
    .run();

  revalidatePath("/surveys");
  redirect(`/surveys/${surveyId}`);
}

export async function updateSurvey(formData: FormData) {
  const user = await requireCapability("manage_surveys");
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  if (!id || !name) return;
  db.update(surveys)
    .set({ name, description })
    .where(and(eq(surveys.id, id), eq(surveys.orgId, user.orgId)))
    .run();
  revalidatePath(`/surveys/${id}`);
  revalidatePath("/surveys");
}

async function setStatus(id: string, status: "draft" | "live" | "closed") {
  const user = await requireCapability("manage_surveys");
  db.update(surveys)
    .set({ status })
    .where(and(eq(surveys.id, id), eq(surveys.orgId, user.orgId)))
    .run();
  revalidatePath(`/surveys/${id}`);
  revalidatePath("/surveys");
}

export async function publishSurvey(formData: FormData) {
  await setStatus(String(formData.get("id") ?? ""), "live");
}
export async function closeSurvey(formData: FormData) {
  await setStatus(String(formData.get("id") ?? ""), "closed");
}
export async function reopenSurvey(formData: FormData) {
  await setStatus(String(formData.get("id") ?? ""), "draft");
}

export async function addQuestion(formData: FormData) {
  const user = await requireCapability("manage_surveys");
  const surveyId = String(formData.get("surveyId") ?? "");
  const prompt = String(formData.get("prompt") ?? "").trim();
  const type = String(formData.get("type") ?? "text");
  if (!surveyId || !prompt) return;
  const owned = db
    .select({ id: surveys.id })
    .from(surveys)
    .where(and(eq(surveys.id, surveyId), eq(surveys.orgId, user.orgId)))
    .get();
  if (!owned) return;
  const existing = db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.surveyId, surveyId))
    .all();
  db.insert(questions)
    .values({
      id: newId("q"),
      surveyId,
      prompt,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      type: type as any,
      order: existing.length,
    })
    .run();
  revalidatePath(`/surveys/${surveyId}`);
}

export async function deleteQuestion(formData: FormData) {
  const user = await requireCapability("manage_surveys");
  const id = String(formData.get("id") ?? "");
  const surveyId = String(formData.get("surveyId") ?? "");
  const owned = db
    .select({ id: surveys.id })
    .from(surveys)
    .where(and(eq(surveys.id, surveyId), eq(surveys.orgId, user.orgId)))
    .get();
  if (!owned) return;
  db.delete(questions).where(eq(questions.id, id)).run();
  revalidatePath(`/surveys/${surveyId}`);
}
