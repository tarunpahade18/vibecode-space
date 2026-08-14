"use client";

import { SignInButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { products } from "@/lib/products";

export default function PricingPage() {
  const { isSignedIn } = useUser();
  const proPlan = products[0];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center space-x-2">
            <span className="text-2xl font-bold text-purple-600">
              VibeCodeSpace
            </span>
          </Link>
          <nav className="flex items-center space-x-6">
            <Link
              href="/"
              className="text-gray-600 hover:text-gray-900"
            >
              Home
            </Link>
            <Link
              href="/pricing"
              className="text-gray-600 hover:text-gray-900"
            >
              Pricing
            </Link>
            {isSignedIn ? (
              <Link
                href="/"
                className="rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
              >
                Dashboard
              </Link>
            ) : (
              <SignInButton mode="modal">
                <button className="rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700">
                  Sign In
                </button>
              </SignInButton>
            )}
          </nav>
        </div>
      </header>

      {/* Pricing Section */}
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-4xl font-bold text-gray-900">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-xl text-gray-600">
            Start building amazing apps with AI today
          </p>
        </div>

        <div className="mt-16 flex justify-center">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-8 text-center text-white">
              <h3 className="text-2xl font-bold">{proPlan.name}</h3>
              <div className="mt-4">
                <span className="text-5xl font-bold">
                  ${(proPlan.price / 100).toFixed(0)}
                </span>
                <span className="text-purple-100">/month</span>
              </div>
              <p className="mt-2 text-purple-100">
                Billed monthly. Cancel anytime.
              </p>
            </div>

            <div className="p-8">
              <p className="mb-6 text-center text-gray-600">
                {proPlan.description}
              </p>

              <ul className="mb-8 space-y-4">
                {proPlan.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <svg
                      className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span className="ml-3 text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              {isSignedIn ? (
                <a
                  href={`/api/checkout?productId=${proPlan.product_id}`}
                  className="block w-full rounded-lg bg-purple-600 py-3 text-center text-lg font-semibold text-white shadow-md transition hover:bg-purple-700"
                >
                  Subscribe Now
                </a>
              ) : (
                <SignInButton mode="modal">
                  <button className="block w-full rounded-lg bg-purple-600 py-3 text-center text-lg font-semibold text-white shadow-md transition hover:bg-purple-700">
                    Get Started
                  </button>
                </SignInButton>
              )}

              <p className="mt-4 text-center text-sm text-gray-500">
                Secure payment powered by DodoPayments
              </p>
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mx-auto mt-20 max-w-3xl">
          <h3 className="text-center text-2xl font-bold text-gray-900">
            Frequently Asked Questions
          </h3>
          <div className="mt-8 space-y-6">
            <div className="rounded-lg border border-gray-200 bg-white p-6">
              <h4 className="text-lg font-semibold text-gray-900">
                What frameworks are supported?
              </h4>
              <p className="mt-2 text-gray-600">
                VibeCodeSpace supports React, Next.js, Vue, Svelte, Angular,
                and more. You can select your preferred framework when generating
                code.
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-6">
              <h4 className="text-lg font-semibold text-gray-900">
                Can I cancel anytime?
              </h4>
              <p className="mt-2 text-gray-600">
                Yes, you can cancel your subscription at any time. Your access
                will continue until the end of your billing period.
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-6">
              <h4 className="text-lg font-semibold text-gray-900">
                Is there a free trial?
              </h4>
              <p className="mt-2 text-gray-600">
                We offer a free tier with limited generations so you can try
                VibeCodeSpace before committing to the Pro plan.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-gray-500 sm:px-6 lg:px-8">
          <p>&copy; 2024 VibeCodeSpace. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
