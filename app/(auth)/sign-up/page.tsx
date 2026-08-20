"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignUpPage() {
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSignUp = async () => {
    setError("");
    const trimmed = apiKey.trim();
    if (!trimmed) {
      setError("Please enter an API key to generate your account.");
      return;
    }

    try {
      const res = await fetch("/api/projects", {
        headers: { Authorization: `Bearer ${trimmed}` },
      });
      if (res.ok) {
        localStorage.setItem("vibecode_api_key", trimmed);
        router.push("/");
      } else {
        setError("Could not create account. Key may already be in use.");
      }
    } catch {
      setError("Could not reach server. Check your connection.");
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <div className="hidden w-1/3 bg-gradient-to-br from-violet-600 to-blue-600 lg:flex lg:flex-col lg:justify-center lg:px-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white">
            vibecode<span className="font-light text-white/70">.space</span>
          </h1>
          <p className="mt-2 text-xl text-violet-100">Start Building Today</p>
        </div>
        <div className="mt-12 border-t border-white/20 pt-8">
          <p className="text-sm text-violet-200">
            No credit card required for free tier
          </p>
        </div>
      </div>

      {/* Sign Up Form */}
      <div className="flex w-full items-center justify-center bg-gray-50 lg:w-2/3">
        <div className="w-full max-w-md px-8">
          <div className="mb-8 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-gray-900">
              Create your account
            </h2>
            <p className="mt-2 text-gray-600">
              Enter an API key to get started
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                API Key
              </label>
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Generate or enter your API key"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-violet-500 focus:ring-2 focus:ring-violet-500 focus:outline-none"
                onKeyDown={(e) => e.key === "Enter" && handleSignUp()}
              />
              <p className="mt-1 text-xs text-gray-400">
                Use any string (e.g. a UUID). Your user record will be created automatically.
              </p>
            </div>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            <button
              onClick={handleSignUp}
              className="w-full rounded-lg bg-violet-600 px-4 py-3 font-medium text-white hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
            >
              Get Started
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <a
              href="/sign-in"
              className="font-medium text-violet-600 hover:text-violet-500"
            >
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}