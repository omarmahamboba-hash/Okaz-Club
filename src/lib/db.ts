import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

/**
 * مصدر البيانات:
 * - Supabase عند ضبط SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY (الإنتاج).
 * - ملفات JSON داخل .data/ أثناء التطوير فقط.
 */
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

export class StorageUnavailableError extends Error {}

export function assertLocalStoreAllowed() {
  if (process.env.NODE_ENV === "production") throw new StorageUnavailableError("Supabase is not configured");
}

const DIR = path.join(process.cwd(), ".data");
let queue: Promise<unknown> = Promise.resolve();

export async function readLocal<T>(name: string): Promise<T[]> {
  assertLocalStoreAllowed();
  try {
    return JSON.parse(await readFile(path.join(DIR, `${name}.json`), "utf8")) as T[];
  } catch {
    return [];
  }
}

/** تعديل ذري متسلسل لمجموعة محلية */
export function updateLocal<T, R>(name: string, fn: (items: T[]) => { items: T[]; result: R }): Promise<R> {
  const run = queue.then(async () => {
    const items = await readLocal<T>(name);
    const { items: next, result } = fn(items);
    await mkdir(DIR, { recursive: true });
    const file = path.join(DIR, `${name}.json`);
    await writeFile(`${file}.tmp`, JSON.stringify(next, null, 2), "utf8");
    await rename(`${file}.tmp`, file);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}
