import { useCallback, useEffect, useRef, useState } from "react";
const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
export async function api(path, method = "GET", data) {
  let r;
  try {
    r = await fetch(base + path, {
      method,
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
    });
  } catch {
    throw Error("Relay could not reach the support service. Check the backend and try again.");
  }
  if (!r.ok) {
    const problem = await r.json().catch(() => ({}));
    throw Error(problem.message || "The support service is unavailable. Try again.");
  }
  return r.json();
}
export function useResource(path, poll = false) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    sequence = useRef(0);
  const refresh = useCallback(async () => {
    const n = ++sequence.current;
    try {
      const value = await api(path);
      if (n === sequence.current) {
        setData(value);
        setError("");
      }
    } catch (e) {
      if (n === sequence.current) setError(e.message);
    }
  }, [path]);
  useEffect(() => {
    refresh();
    const id = poll
      ? setInterval(() => {
          if (!document.hidden) refresh();
        }, 3000)
      : null;
    return () => {
      sequence.current++;
      clearInterval(id);
    };
  }, [refresh, poll]);
  function accept(value) {
    sequence.current++;
    setData(value);
    setError("");
  }
  return { data, error, refresh, accept };
}
export const statusName = (s) =>
  ({
    ASSISTANT: "With assistant",
    HUMAN: "With support team",
    RESOLVED: "Resolved",
    OPEN: "Open",
    IN_PROGRESS: "In progress",
  })[s] || s;
export const time = (s) =>
  new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(s));
export const stamp = (s) =>
  new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(s));
