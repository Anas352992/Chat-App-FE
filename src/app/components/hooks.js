"use client";

import { useEffect, useState } from "react";
import api from "../lib/api";
import { USERNAME_REGEX } from "./utils";

export function useOutsideClick(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onOutside();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onOutside]);
}

export function useUserSearch(query) {
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setStatus("idle");
      return;
    }
    if (!USERNAME_REGEX.test(q)) {
      setResults([]);
      setStatus("invalid");
      return;
    }

    setStatus("loading");
    let cancelled = false;
    const timer = setTimeout(() => {
      api
        .get("/chat/users", { params: { username: q } })
        .then((res) => {
          if (!cancelled) {
            setResults(res.data);
            setStatus("done");
          }
        })
        .catch(() => {
          if (!cancelled) {
            setResults([]);
            setStatus("done");
          }
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return { results, status };
}
