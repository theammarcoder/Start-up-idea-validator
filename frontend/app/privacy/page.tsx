import Link from 'next/link'

export default function PrivacyPolicyPage() {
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
          <h2 className="text-4xl md:text-5xl font-bold text-gray-100 mb-4">Privacy Policy</h2>
          <p className="text-gray-600 dark:text-gray-400">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>

        {/* Content */}
        <div className="prose prose-lg dark:prose-invert max-w-none">
          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">1. Introduction</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Welcome to Startup Validator. We are committed to protecting your personal information and your right to privacy. 
              This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our service.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">2. Information We Collect</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We collect information that you provide directly to us, including:
            </p>
            <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2 mb-4">
              <li><strong>Account Information:</strong> Name, email address, and password when you create an account</li>
              <li><strong>Idea Data:</strong> Startup ideas and related information you submit for validation</li>
              <li><strong>Usage Data:</strong> Information about how you interact with our platform</li>
            </ul>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">3. How We Use Your Information</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We use the information we collect to:
            </p>
            <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2 mb-4">
              <li>Provide, maintain, and improve our services</li>
              <li>Process and analyze your startup ideas using AI</li>
              <li>Send you technical notices and support messages</li>
              <li>Respond to your comments and questions</li>
              <li>Monitor and analyze usage patterns and trends</li>
            </ul>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">4. Data Security</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We implement appropriate technical and organizational measures to protect your personal information. 
              This includes encryption of passwords, secure data transmission, and restricted access to personal data.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">5. Data Sharing</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We do not sell, trade, or rent your personal information to third parties. We may share your information only:
            </p>
            <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2 mb-4">
              <li>With AI service providers (like Google Gemini) to process your ideas</li>
              <li>When required by law or to protect our rights</li>
              <li>With your explicit consent</li>
            </ul>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">6. Your Rights</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              You have the right to:
            </p>
            <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2 mb-4">
              <li>Access and receive a copy of your personal data</li>
              <li>Request correction of inaccurate data</li>
              <li>Request deletion of your personal data</li>
              <li>Object to processing of your personal data</li>
              <li>Request data portability</li>
            </ul>
          </section>

          <section className="mb-8">
          <h3 className="text-2xl font-bold text-gray-100 mb-4">8. Children’s Privacy</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We use authentication tokens to maintain your session. These are stored locally and used solely for 
              authentication purposes. We do not use tracking cookies for advertising purposes.
            </p>
          </section>

          <section className="mb-8">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">8. Children’s Privacy</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Our service is not intended for individuals under the age of 13. We do not knowingly collect 
              personal information from children under 13.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-100 mb-4">9. Changes to This Policy</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting 
              the new Privacy Policy on this page and updating the “Last updated” date.
            </p>
          </section>

          <section className="mb-8">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">10. Contact Us</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              If you have questions about this Privacy Policy, please contact us at:
            </p>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Email: privacy@startupvalidator.com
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
