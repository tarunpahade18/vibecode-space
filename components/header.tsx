"use client";

import { memo } from "react";
import { SignInButton, UserButton, useUser } from "@clerk/nextjs";
import GithubIcon from "@/components/icons/github-icon";
import Link from "next/link";

function Header() {
  const { isSignedIn } = useUser();

  return (
    <header className="relative mx-auto flex w-full shrink-0 items-center justify-between py-6">
      <Link href="/" className="flex flex-row items-center gap-2">
        <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-xl font-bold text-transparent">
          vibecode
        </span>
        <span className="text-xl font-light text-gray-400">.space</span>
      </Link>

      <nav className="flex items-center gap-4">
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
        <a
          href="https://github.com/nutlope/llamacoder"
          target="_blank"
          className="hidden items-center gap-3 rounded-xl border border-gray-300 bg-white px-2 py-2 text-sm font-medium text-gray-700 sm:flex"
        >
          <GithubIcon className="h-[18px] w-[18px]" />
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-gray-900">7k stars</span>
          </div>
        </a>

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
            <button className="rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              Get Started
            </button>
          </SignInButton>
        )}
      </nav>
    </header>
  );
}

export default memo(Header);
