import Link from 'next/link'

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-gray-100">
      <div className="mx-auto max-w-4xl px-4 py-12 md:py-20">
        {/* Header */}
        <div className="mb-12 text-center">
          <Link href="/" className="inline-block mb-4">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 bg-clip-text text-transparent">
              Startup Validator
            </h1>
          </Link>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-100 mb-4">Terms & Conditions</h2>
          <p className="text-gray-600 dark:text-gray-400">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>

        {/* Content */}
        <div className="prose prose-lg dark:prose-invert max-w-none">
          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">1. Acceptance of Terms</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              By accessing or using Startup Validator, you agree to be bound by these Terms and Conditions. 
              If you disagree with any part of these terms, you may not access the service.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">2. Description of Service</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Startup Validator is an AI-powered platform that provides analysis and validation of startup ideas. 
              Our service includes SWOT analysis, market validation, competitor insights, and feasibility assessments.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">3. User Accounts</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              To use certain features, you must register for an account. You agree to:
            </p>
            <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2 mb-4">
              <li>Provide accurate, current, and complete information</li>
              <li>Maintain and update your account information</li>
              <li>Maintain the security of your password</li>
              <li>Accept responsibility for all activities under your account</li>
              <li>Notify us immediately of any unauthorized use</li>
            </ul>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">4. User Content</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              You retain ownership of any ideas and content you submit. By submitting content, you grant us a 
              license to use, process, and analyze it for the purpose of providing our service. You are responsible 
              for ensuring your content does not violate any laws or third-party rights.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">5. AI Analysis Disclaimer</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Our AI-generated analyses are provided for informational purposes only. They should not be considered 
              as professional business, legal, or financial advice. The analyses are generated using AI models and 
              may contain inaccuracies or biases.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">6. Prohibited Uses</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              You agree not to:
            </p>
            <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2 mb-4">
              <li>Use the service for any unlawful purpose</li>
              <li>Attempt to gain unauthorized access to any part of the service</li>
              <li>Interfere with or disrupt the service or servers</li>
              <li>Use automated systems to access the service without permission</li>
              <li>Copy, modify, or create derivative works of the service</li>
            </ul>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">7. Intellectual Property</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              The service and its original content, features, and functionality are owned by Startup Validator and 
              are protected by international copyright, trademark, and other intellectual property laws.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">8. Limitation of Liability</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              To the maximum extent permitted by law, Startup Validator shall not be liable for any indirect, 
              incidental, special, consequential, or punitive damages resulting from your use or inability to use 
              the service.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">9. Termination</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We may terminate or suspend your account and access to the service immediately, without prior notice, 
              for any breach of these Terms and Conditions.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">10. Changes to Terms</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We reserve the right to modify these terms at any time. We will notify users of any material changes 
              by updating the “Last updated” date. Your continued use of the service constitutes acceptance of the 
               modified terms.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">11. Governing Law</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              These Terms shall be governed by and construed in accordance with applicable laws, without regard to 
              its conflict of law provisions.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">12. Contact Information</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              If you have any questions about these Terms, please contact us at:
            </p>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Email: legal@startupvalidator.com
            </p>
          </section>
        </div>

        {/* Back link */}
        <div className="mt-12 text-center">
          <Link
            href="/"
            className="inline-block px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-semibold hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-300"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  )
}
