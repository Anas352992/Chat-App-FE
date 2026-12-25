"use client";

import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { loginUser, signupUser } from "../redux/slice";
import VerifyCode from "./VerifyCode";

export default function AuthPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const isAuthLoading = useSelector((state) => state.AuthManager.isAuthLoading);

  const [isSignUp, setIsSignUp] = useState(false);
  const [serverError, setServerError] = useState("");
  const [pendingUser, setPendingUser] = useState("");

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [touched, setTouched] = useState({
    username: false,
    email: false,
    password: false,
    confirmPassword: false,
  });

  const [errors, setErrors] = useState({});

  const validate = (data = formData, touchedFields = touched) => {
    const newErrors = {};

    if (touchedFields.username) {
      if (!data.username) {
        newErrors.username = "Username is required.";
      } else if (data.username.length < 6) {
        newErrors.username = "Username must be at least 6 characters long.";
      } else if (!/^[a-zA-Z0-9]+$/.test(data.username)) {
        newErrors.username = "Username can only contain letters and numbers.";
      }
    }

    if (isSignUp && touchedFields.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!data.email) {
        newErrors.email = "Email address is required.";
      } else if (!emailRegex.test(data.email)) {
        newErrors.email = "Please enter a valid email address.";
      }
    }

    if (touchedFields.password) {
      const passwordRegex =
        /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!\%*?&]{8,}$/;
      if (!data.password) {
        newErrors.password = "Password is required.";
      } else if (data.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters long.";
      } else if (!passwordRegex.test(data.password)) {
        newErrors.password =
          "Password must include letters, numbers, and a special character.";
      }
    }

    if (isSignUp && touchedFields.confirmPassword) {
      if (!data.confirmPassword) {
        newErrors.confirmPassword = "Please confirm your password.";
      } else if (data.confirmPassword !== data.password) {
        newErrors.confirmPassword = "Passwords do not match.";
      }
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) setServerError("");
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    const updatedTouched = { ...touched, [name]: true };
    setTouched(updatedTouched);
    setErrors(validate(formData, updatedTouched));
  };

  const toggleAuthMode = () => {
    setIsSignUp((prev) => !prev);
    setFormData({ username: "", email: "", password: "", confirmPassword: "" });
    setTouched({
      username: false,
      email: false,
      password: false,
      confirmPassword: false,
    });
    setErrors({});
    setServerError("");
  };

  const enterApp = () => {
    document.cookie = "isLoggedIn=true; path=/; max-age=86400";
    router.replace("/Main-Screen");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const allTouched = {
      username: true,
      email: isSignUp,
      password: true,
      confirmPassword: isSignUp,
    };
    setTouched(allTouched);

    const validationErrors = validate(formData, allTouched);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setServerError("");

    const thunk = isSignUp ? signupUser : loginUser;
    const payload = isSignUp
      ? {
          userName: formData.username,
          userEmail: formData.email,
          userPass: formData.password,
        }
      : {
          userName: formData.username,
          userPass: formData.password,
        };

    const result = await dispatch(thunk(payload));

    if (thunk.fulfilled.match(result)) {
      if (result.payload.needsVerification) {
        setPendingUser(result.payload.userName);
      } else {
        enterApp();
      }
    } else {
      setServerError(result.payload || "Something went wrong");
    }
  };

  const inputClass = (hasError) =>
    `w-full px-4 py-3 rounded-xl border text-sm text-gray-900 transition focus:outline-none focus:ring-2 ${
      hasError
        ? "border-red-500 focus:ring-red-200 bg-red-50/30"
        : "border-gray-300 focus:border-purple-600 focus:ring-purple-200"
    }`;

  if (pendingUser) {
    return (
      <VerifyCode
        userName={pendingUser}
        onVerified={enterApp}
        onBack={() => setPendingUser("")}
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-purple-700 p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-8 transition-all duration-300">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-purple-100 rounded-2xl mb-3 text-purple-600">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            {isSignUp ? "Create Account" : "Welcome Back"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isSignUp
              ? "Join our chat app and start messaging!"
              : "Sign in to jump back into your chats"}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Username
            </label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="e.g. john123"
              className={inputClass(errors.username)}
            />
            {errors.username && (
              <p className="text-xs text-red-500 mt-1.5">{errors.username}</p>
            )}
          </div>

          {isSignUp && (
            <div className="transition-all duration-300">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="you@example.com"
                className={inputClass(errors.email)}
              />
              {errors.email && (
                <p className="text-xs text-red-500 mt-1.5">{errors.email}</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="••••••••"
              className={inputClass(errors.password)}
            />
            {errors.password && (
              <p className="text-xs text-red-500 mt-1.5">{errors.password}</p>
            )}
          </div>

          {isSignUp && (
            <div className="transition-all duration-300">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="••••••••"
                className={inputClass(errors.confirmPassword)}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-red-500 mt-1.5">
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          )}

          <div className="text-center pt-2">
            {!isSignUp ? (
              <p className="text-xs sm:text-sm text-gray-600">
                Don't have any account?{" "}
                <button
                  type="button"
                  onClick={toggleAuthMode}
                  disabled={isAuthLoading}
                  className="font-semibold text-purple-600 hover:text-purple-800 underline focus:outline-none ml-1 cursor-pointer"
                >
                  Sign up
                </button>
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-gray-600">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={toggleAuthMode}
                  disabled={isAuthLoading}
                  className="font-semibold text-purple-600 hover:text-purple-800 underline focus:outline-none ml-1 cursor-pointer"
                >
                  Log in
                </button>
              </p>
            )}
          </div>

          {serverError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-2 text-center">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={isAuthLoading}
            className="w-full mt-4 py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-xl shadow-lg shadow-purple-600/30 transition duration-200 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isAuthLoading ? "Please wait..." : isSignUp ? "Sign Up" : "Log In"}
          </button>
        </form>
      </div>
    </div>
  );
}
