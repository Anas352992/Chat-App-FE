"use client";
import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import ChatLayout from "../components/ChatLayout";

export default function MainScreenPage() {
  const router = useRouter();
  const { currentUser, isLoading } = useSelector((s) => s.AuthManager);

  useEffect(() => {
    
    if (!localStorage.getItem("token")) router.replace("/loginPage");
  }, [currentUser, isLoading, router]);

  if (!currentUser) return null;

  return <ChatLayout />;
}