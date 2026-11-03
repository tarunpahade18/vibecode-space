"use client";

import { memo } from "react";
import Link from "next/link";
import { SignInButton, UserButton, useUser } from "@clerk/nextjs";

function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <img
      src="/logo.svg"
      alt="Vibecode Space"
      className={`rounded-lg ${className}`}
      width={28}
      height={28}
    />
  );
}

function Header() {
  const { isSignedIn } = useUser();

  return (
    <header className="relative mx-auto flex w-full shrink-0 items-center justify-between py-6">
      <Link href="/" className="flex flex-row items-center gap-2.5">
        <LogoMark />
        <span className="text-xl font-black tracking-[0.16em] text-[#E50914]">
          VIBECODE SPACE
        </span>
      </Link>

      <nav className="flex items-center gap-4">
        <Link
          href="/"
          className="hidden text-sm font-medium text-gray-600 hover:text-gray-900 sm:block"
        >
          Games
        </Link>
        <Link
          href="/build"
          className="hidden text-sm font-medium text-gray-600 hover:text-gray-900 sm:block"
        >
          AI Builder
        </Link>
        {isSignedIn && (
          <Link
            href="/projects"
            className="hidden text-sm font-medium text-gray-600 hover:text-gray-900 sm:block"
          >
            Projects
          </Link>
        )}
        <Link
          href="/pricing"
          className="hidden text-sm font-medium text-gray-600 hover:text-gray-900 sm:block"
        >
          Pricing
        </Link>
        {isSignedIn ? (
          <UserButton
            appearance={{
              elements: {
                avatarBox: "h-8 w-8",
              },
            }}
          />
        ) : (
          <SignInButton mode="modal">
            <button className="rounded-lg bg-[#E50914] px-4 py-2 text-sm font-medium text-white hover:bg-[#c40812]">
              Get Started
            </button>
          </SignInButton>
        )}
      </nav>
    </header>
  );
}

export default memo(Header);
