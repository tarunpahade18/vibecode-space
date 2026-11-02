import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Vibecode Space",
  description: "Terms of Service for Vibecode Space - Browser Games Arcade",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
        <p className="text-sm text-muted-foreground mb-8">Last updated: August 21, 2026</p>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
          <section>
            <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              By accessing or using Vibecode Space (&quot;the Service&quot;), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Description of Service</h2>
            <p className="text-muted-foreground leading-relaxed">
              Vibecode Space is an AI-powered mobile application that helps users generate React web applications using natural language prompts. The Service includes code generation, live preview, and project management features.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. User Accounts</h2>
            <p className="text-muted-foreground leading-relaxed">
              You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use of your account.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. AI-Generated Content</h2>
            <p className="text-muted-foreground leading-relaxed">The Service uses AI to generate code based on your prompts. You acknowledge that:</p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 mt-2">
              <li>Generated code may contain errors or security vulnerabilities</li>
              <li>You are responsible for reviewing and testing generated code before use</li>
              <li>We are not liable for any damages arising from the use of AI-generated code</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Intellectual Property</h2>
            <p className="text-muted-foreground leading-relaxed">
              You retain ownership of the code and projects you create using the Service. We do not claim ownership over your generated content.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Acceptable Use</h2>
            <p className="text-muted-foreground leading-relaxed">You agree not to use the Service to:</p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 mt-2">
              <li>Generate malicious, harmful, or illegal content</li>
              <li>Attempt to reverse engineer or exploit the Service</li>
              <li>Interfere with or disrupt the Service</li>
              <li>Violate any applicable laws or regulations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. API Usage</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you configure your own API keys for AI services, you are subject to those services&apos; terms of use. We are not responsible for any charges incurred through your API usage.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. Limitation of Liability</h2>
            <p className="text-muted-foreground leading-relaxed">
              The Service is provided &quot;as is&quot; without warranties of any kind. We shall not be liable for any indirect, incidental, special, consequential, or punitive damages.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">9. Termination</h2>
            <p className="text-muted-foreground leading-relaxed">
              We reserve the right to suspend or terminate your access to the Service at any time, with or without cause, with or without notice.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">10. Changes to Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may modify these terms at any time. Continued use of the Service after changes constitutes acceptance of the new terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">11. Contact</h2>
            <p className="text-muted-foreground leading-relaxed">Questions about these Terms? Contact us at:</p>
            <p className="text-muted-foreground mt-2">
              Email: <a href="mailto:support@vibecodeai.space" className="text-primary hover:underline">support@vibecodeai.space</a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
