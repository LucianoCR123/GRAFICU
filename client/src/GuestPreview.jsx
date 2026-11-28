import { createContext, useContext, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

const PreviewContext = createContext(false);
const modeKey = "graficu:guest-preview";
const voteKey = (id) => `graficu:guest-vote:${id}`;

export function GuestPreviewProvider({ children }) {
  const [params] = useSearchParams();
  const requested = params.get("prueba");
  const [enabled, setEnabled] = useState(() => {
    try {
      return sessionStorage.getItem(modeKey) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (requested !== "1" && requested !== "0") return;
    setEnabled(requested === "1");
    try {
      sessionStorage.setItem(modeKey, requested);
    } catch {
      // Guest navigation still works for the current visit.
    }
  }, [requested]);

  return <PreviewContext.Provider value={requested === null ? enabled : requested === "1"}>
    {children}
  </PreviewContext.Provider>;
}

export function useGuestPreview() {
  return useContext(PreviewContext);
}

export function readGuestVote(pollId) {
  try {
    return JSON.parse(localStorage.getItem(voteKey(pollId))) ?? null;
  } catch {
    return null;
  }
}

export function saveGuestVote(pollId, vote) {
  try {
    localStorage.setItem(voteKey(pollId), JSON.stringify(vote));
  } catch {
    // The current question can still reveal its results.
  }
  return vote;
}
