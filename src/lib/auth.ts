import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteField,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

export type SessionUser = {
  id: string;
  fullName: string;
  email: string;
  company: string;
  role: string;
};

const SESSION_KEY = "freshtwin_session";

// ---------- Password hashing ---------------------------------------------------------------
// Passwords are never stored in plain text: PBKDF2-SHA256 with a per-user random salt.
// Accounts created before hashing was added still have a plain `password` field; they are
// upgraded to a hash on their next successful login.
//
// NOTE: this is still client-side auth against a readable Firestore collection. For
// production, move to Firebase Authentication and lock the `users` collection with rules.

const ITERATIONS = 150_000;

const toHex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string) => new Uint8Array(hex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));

async function pbkdf2(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(bits);
}

async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return {
    passwordHash: await pbkdf2(password, salt),
    passwordSalt: toHex(salt.buffer as ArrayBuffer),
  };
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyPassword(data: Record<string, unknown>, password: string) {
  if (typeof data.passwordHash === "string" && typeof data.passwordSalt === "string") {
    return safeEqual(await pbkdf2(password, fromHex(data.passwordSalt)), data.passwordHash);
  }
  return typeof data.password === "string" && safeEqual(data.password, password);
}

const normaliseEmail = (e: string) => e.trim().toLowerCase();

async function findUsersByEmail(email: string) {
  const exact = email.trim();
  const lower = normaliseEmail(email);
  const snaps = await Promise.all(
    [...new Set([exact, lower])].map((e) =>
      getDocs(query(collection(db, "users"), where("email", "==", e))),
    ),
  );
  const seen = new Set<string>();
  return snaps
    .flatMap((s) => s.docs)
    .filter((d) => (seen.has(d.id) ? false : (seen.add(d.id), true)));
}

// ---------- Account API -------------------------------------------------------------------

export async function signupUser(input: {
  fullName: string;
  email: string;
  password: string;
  company: string;
  role: string;
}) {
  const email = normaliseEmail(input.email);
  if ((await findUsersByEmail(email)).length) {
    throw new Error("An account with this email already exists.");
  }
  const { password, ...profile } = input;
  const docRef = await addDoc(collection(db, "users"), {
    ...profile,
    fullName: input.fullName.trim(),
    company: input.company.trim(),
    email,
    ...(await hashPassword(password)),
    createdAt: serverTimestamp(),
  });
  const user: SessionUser = {
    id: docRef.id,
    fullName: input.fullName.trim(),
    email,
    company: input.company.trim(),
    role: input.role,
  };
  setSession(user);
  return user;
}

export async function loginUser(email: string, password: string) {
  const docs = await findUsersByEmail(email);
  let match: (typeof docs)[number] | undefined;
  for (const d of docs) {
    if (await verifyPassword(d.data(), password)) {
      match = d;
      break;
    }
  }
  if (!match) throw new Error("Invalid email or password.");
  const data = match.data();
  if (typeof data.password === "string") {
    // Upgrade legacy plain-text password to a hash.
    await updateDoc(match.ref, {
      ...(await hashPassword(password)),
      password: deleteField(),
    }).catch(() => undefined);
  }
  const user: SessionUser = {
    id: match.id,
    fullName: data.fullName,
    email: data.email,
    company: data.company,
    role: data.role,
  };
  setSession(user);
  return user;
}

export async function updateProfile(userId: string, patch: { fullName: string; company: string }) {
  await updateDoc(doc(db, "users", userId), {
    fullName: patch.fullName.trim(),
    company: patch.company.trim(),
  });
  const s = getSession();
  if (s && s.id === userId)
    setSession({ ...s, fullName: patch.fullName.trim(), company: patch.company.trim() });
}

export async function changePassword(userId: string, current: string, next: string) {
  if (next.length < 6) throw new Error("New password must be at least 6 characters.");
  const snap = await getDoc(doc(db, "users", userId));
  if (!snap.exists() || !(await verifyPassword(snap.data(), current)))
    throw new Error("Current password is incorrect.");
  await updateDoc(snap.ref, { ...(await hashPassword(next)), password: deleteField() });
}

export function setSession(user: SessionUser) {
  if (typeof window !== "undefined") {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }
}

export function getSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function logout() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(SESSION_KEY);
  }
}
