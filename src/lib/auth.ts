import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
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

export async function signupUser(input: {
  fullName: string;
  email: string;
  password: string;
  company: string;
  role: string;
}) {
  const existing = await getDocs(
    query(collection(db, "users"), where("email", "==", input.email))
  );
  if (!existing.empty) {
    throw new Error("An account with this email already exists.");
  }
  const docRef = await addDoc(collection(db, "users"), {
    ...input,
    createdAt: serverTimestamp(),
  });
  const user: SessionUser = {
    id: docRef.id,
    fullName: input.fullName,
    email: input.email,
    company: input.company,
    role: input.role,
  };
  setSession(user);
  return user;
}

export async function loginUser(email: string, password: string) {
  const snap = await getDocs(
    query(collection(db, "users"), where("email", "==", email))
  );
  if (snap.empty) throw new Error("Invalid email or password.");
  const match = snap.docs.find((d) => d.data().password === password);
  if (!match) throw new Error("Invalid email or password.");
  const data = match.data();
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
