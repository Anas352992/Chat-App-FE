"use client";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { ItemsonRefresh } from "./slice";

export default function SessionProvider({ children }) {
  const dispatch = useDispatch();

  useEffect(() => {
    const restoreSession = () => {
      const token = localStorage.getItem("token");
      if (token) dispatch(ItemsonRefresh());
    };

    
    restoreSession();

  
    const handlePageShow = (e) => {
      if (e.persisted) restoreSession();
    };
    window.addEventListener("pageshow", handlePageShow);

    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [dispatch]);

  return children;
}