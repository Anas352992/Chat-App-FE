"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { verifyEmail } from "../redux/slice";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function VerifyCode({ userName, onVerified, onBack }) {
  const dispatch = useDispatch();
  const isAuthLoading = useSelector((state) => state.AuthManager.isAuthLoading);

  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [wait, setWait] = useState(60);

  // countdown for the resend button
  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    const result = await dispatch(verifyEmail({ userName, code }));
    if (verifyEmail.fulfilled.match(result)) onVerified();
    else setError(result.payload);
  };

  const handleResend = async () => {
    setError("");
    setInfo("");
    try {
      await axios.post(`${BASE}/auth/resend-code`, { userName });
      setCode("");
      setInfo("A new code is on its way.");
      setWait(60);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-purple-700 p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900 text-center">
          Verify your email
        </h1>
        <p className="text-sm text-gray-500 mt-1 text-center">
          Enter the 6 digit code we emailed you. Check spam too.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="Verification code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="000000"
            className="w-full px-4 py-3 rounded-xl border border-gray-300 text-center text-2xl tracking-widest text-gray-900 focus:outline-none focus:ring-2 focus:border-purple-600 focus:ring-purple-200"
          />

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-2 text-center">
              {error}
            </p>
          )}
          {info && <p className="text-sm text-green-700 text-center">{info}</p>}

          <button
            type="submit"
            disabled={code.length !== 6 || isAuthLoading}
            className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-xl cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isAuthLoading ? "Please wait..." : "Verify"}
          </button>
        </form>

        <div className="flex justify-between mt-4 text-sm">
          <button
            type="button"
            onClick={onBack}
            className="text-gray-600 underline cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleResend}
            disabled={wait > 0}
            className="font-semibold text-purple-600 cursor-pointer disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
          </button>
        </div>
      </div>
    </div>
  );
}
