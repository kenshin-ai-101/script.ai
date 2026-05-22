"use client";

import type { Descendant } from "slate";
import { LoroDoc } from "loro-crdt";

import { getLoroSnapshot, putLoroSnapshot } from "@/lib/laper-idb";
import {
  LoroProjectSession,
  releaseLoroProjectSession,
} from "@/lib/laper-lorosync";
import { plateToSlateValue, slateValueToPlateRoot } from "@laper/loro/script/plate-serializer";
import { readPlateJsonFromDoc, writePlateRootToDoc } from "@laper/loro/script/plate-loro";
import { extractPlateText, plainTextToPlateRoot } from "@laper/loro/script/plate-text";

const OUTLINE_KEY = "storyOutline";

function setLoroTextContent(
  text: ReturnType<LoroDoc["getText"]>,
  content: string,
) {
  const len = text.length;
  if (len > 0) text.delete(0, len);
  if (content.length > 0) text.insert(0, content);
}

function readPlainTextFromDoc(doc: LoroDoc): string {
  try {
    const plate = readPlateJsonFromDoc(doc);
    const extracted = extractPlateText(plate).trim();
    if (extracted) return extracted;
  } catch {
    /* plateScript may be absent */
  }

  try {
    return doc.getText(OUTLINE_KEY).toString();
  } catch {
    return "";
  }
}

function writePlainTextToDoc(doc: LoroDoc, text: string) {
  const outline = doc.getText(OUTLINE_KEY);
  setLoroTextContent(outline, text);
  writePlateRootToDoc(doc, plainTextToPlateRoot(text));
}

async function openDoc(userId: string, projectId: string) {
  const row = await getLoroSnapshot(userId, projectId);
  const doc = new LoroDoc();
  if (row?.snapshot?.length) {
    doc.import(row.snapshot);
  }
  return doc;
}

async function persistDoc(userId: string, projectId: string, doc: LoroDoc) {
  const snapshot = doc.export({ mode: "snapshot" });
  await putLoroSnapshot({
    userId,
    projectId,
    snapshot,
    updatedAt: Date.now(),
    size: snapshot.length,
  });
}

/** Opens a retained sync session (editor should release on unmount). */
export async function openScriptSession(userId: string, projectId: string) {
  return LoroProjectSession.open(userId, projectId);
}

export { releaseLoroProjectSession };

export async function loadScriptPlateValue(
  userId: string,
  projectId: string,
): Promise<Descendant[]> {
  const session = await LoroProjectSession.open(userId, projectId);
  const value = session.getPlateValue();
  session.release();
  return value;
}

export async function saveScriptPlateValue(
  userId: string,
  projectId: string,
  nodes: Descendant[],
) {
  const session = await LoroProjectSession.open(userId, projectId);
  await session.setPlateValue(nodes);
  await session.flush();
  session.release();
}

export async function loadScriptPlainText(
  userId: string,
  projectId: string,
): Promise<string> {
  const doc = await openDoc(userId, projectId);
  return readPlainTextFromDoc(doc);
}

export async function saveScriptPlainText(
  userId: string,
  projectId: string,
  text: string,
): Promise<void> {
  const doc = await openDoc(userId, projectId);
  writePlainTextToDoc(doc, text);
  await persistDoc(userId, projectId, doc);
}

export async function seedScriptPlainText(
  userId: string,
  projectId: string,
  text: string,
) {
  const row = await getLoroSnapshot(userId, projectId);
  if (row?.snapshot?.length) return;
  await saveScriptPlainText(userId, projectId, text);
}

export async function seedScriptPlateRoot(
  userId: string,
  projectId: string,
  plateRoot: unknown,
) {
  const row = await getLoroSnapshot(userId, projectId);
  if (row?.snapshot?.length) return;
  const nodes = plateToSlateValue(plateRoot);
  await saveScriptPlateValue(userId, projectId, nodes);
}
