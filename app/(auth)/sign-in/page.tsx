import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <div className="hidden w-1/3 bg-gradient-to-br from-violet-600 to-blue-600 lg:flex lg:flex-col lg:justify-center lg:px-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white">
            vibecode<span className="font-light text-white/70">.space</span>
          </h1>
          <p className="mt-2 text-xl text-violet-100">
            AI-Powered App Builder
          </p>
        </div>
        <div className="space-y-6">
          <div className="flex items-start space-x-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white/20">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Idea to App in Seconds</h3>
              <p className="text-violet-100">Describe what you want, get a working app</p>
            </div>
          </div>
          <div className="flex items-start space-x-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white/20">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">React, Next.js, Vue, Svelte</h3>
              <p className="text-violet-100">Your favorite framework, your choice</p>
            </div>
          </div>
          <div className="flex items-start space-x-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white/20">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Built-in Database & Env Vars</h3>
              <p className="text-violet-100">Store secrets and connect to your backend</p>
            </div>
          </div>
        </div>
        <div className="mt-12 border-t border-white/20 pt-8">
          <p className="text-sm text-violet-200">
            Like v0, but for full-stack apps
          </p>
        </div>
      </div>

      {/* Sign In Form */}
      <div className="flex w-full items-center justify-center bg-gray-50 lg:w-2/3">
        <div className="w-full max-w-md px-8">
          <div className="mb-8 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-gray-900">Welcome back</h2>
            <p className="mt-2 text-gray-600">
              Sign in to continue building with vibecode.space
            </p>
          </div>
          <SignIn
            routing="path"
            path="/sign-in"
            signUpUrl="/sign-up"
            appearance={{
              elements: {
                rootBox: "mx-auto",
                card: "shadow-lg",
              },
            }}
          />
          <p className="mt-6 text-center text-sm text-gray-500">
            Don&apos;t have an account?{" "}
            <a href="/sign-up" className="font-medium text-violet-600 hover:text-violet-500">
              Sign up for free
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
