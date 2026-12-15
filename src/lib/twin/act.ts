import { toast } from "sonner";

/**
 * Run a Firestore write and report the outcome. `ok` may be a fixed message or derived from
 * the result. Returns true on success so callers can close dialogs only when saved.
 */
export async function act<T>(
  work: Promise<T>,
  ok?: string | ((result: T) => string),
): Promise<boolean> {
  try {
    const result = await work;
    const msg = typeof ok === "function" ? ok(result) : ok;
    if (msg) toast.success(msg);
    return true;
  } catch (e) {
    const err = e as { code?: string; message?: string };
    toast.error(
      err.code === "permission-denied"
        ? "Firestore rejected the change (permission denied). Check your security rules."
        : (err.message ?? "Something went wrong saving your change."),
    );
    return false;
  }
}
