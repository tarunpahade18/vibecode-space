import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-1/3 bg-gradient-to-br from-violet-600 to-blue-600 lg:flex lg:flex-col lg:justify-center lg:px-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white">VIBECODE SPACE</h1>
          <p className="mt-2 text-xl text-violet-100">Start Playing Today</p>
        </div>
        <div className="mt-12 border-t border-white/20 pt-8">
          <p className="text-sm text-violet-200">
            No credit card required for free tier
          </p>
        </div>
      </div>

      <div className="flex w-full items-center justify-center bg-gray-50 lg:w-2/3">
        <div className="w-full max-w-md px-8">
          <div className="mb-8 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-gray-900">
              Create your account
            </h2>
            <p className="mt-2 text-gray-600">Get started for free</p>
          </div>
          <SignUp
            routing="path"
            path="/sign-up"
            signInUrl="/sign-in"
            appearance={{
              elements: {
                rootBox: "mx-auto",
                card: "shadow-lg",
              },
            }}
          />
        </div>
      </div>
    </div>
  );
}
