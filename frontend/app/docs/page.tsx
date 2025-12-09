import Link from 'next/link'

export default function DocumentationPage() {
  return (
    <main className="min-h-screen bg-slate-950">
      <div className="mx-auto max-w-4xl px-4 py-12 md:py-20">
        {/* Header */}
        <div className="mb-12 text-center">
          <Link href="/" className="inline-block mb-4">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 bg-clip-text text-transparent">
              Startup Validator
            </h1>
          </Link>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 mb-4">Documentation</h2>
          <p className="text-gray-600 dark:text-gray-400">Learn how to use Startup Validator effectively</p>
        </div>

        {/* Content */}
        <div className="prose prose-lg dark:prose-invert max-w-none">
          <section className="mb-12">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Getting Started</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Welcome to Startup Validator! This guide will help you get started with validating your startup ideas.
            </p>
            <ol className="list-decimal pl-6 text-gray-700 dark:text-gray-300 space-y-3 mb-4">
              <li><strong>Create an Account:</strong> Sign up for a free account using your email address</li>
              <li><strong>Submit Your Idea:</strong> Enter your startup idea title and description</li>
              <li><strong>Get Analysis:</strong> Our AI will analyze your idea and provide comprehensive insights</li>
              <li><strong>Review Results:</strong> Explore SWOT analysis, market validation, and feasibility scores</li>
              <li><strong>Save & Track:</strong> Save your validated ideas and track them over time</li>
            </ol>
          </section>

          <section className="mb-12">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Understanding Analysis Results</h3>
            
            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">SWOT Analysis</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                Our AI analyzes your startup idea across four key dimensions:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2 mb-4">
                <li><strong>Strengths:</strong> Internal positive attributes of your idea</li>
                <li><strong>Weaknesses:</strong> Internal areas that need improvement</li>
                <li><strong>Opportunities:</strong> External factors that could benefit your idea</li>
                <li><strong>Threats:</strong> External challenges and risks</li>
              </ul>
            </div>

            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Market Validation</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Get insights into market demand, target audience, and market size potential for your startup idea.
              </p>
            </div>

            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Competitor Landscape</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Understand who your competitors are and how your idea differentiates in the market.
              </p>
            </div>

            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Feasibility Score</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                A score from 0-100 indicating how feasible your startup idea is based on multiple factors:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2">
                <li><strong>90-100:</strong> Highly feasible - Strong potential for success</li>
                <li><strong>70-89:</strong> Feasible - Good potential with some considerations</li>
                <li><strong>50-69:</strong> Moderately feasible - Requires significant work</li>
                <li><strong>Below 50:</strong> Challenging - Major obstacles to overcome</li>
              </ul>
            </div>

            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Actionable Next Steps</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Get specific, actionable recommendations on what to do next to move your startup idea forward.
              </p>
            </div>
          </section>

          <section className="mb-12">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Best Practices</h3>
            <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-3 mb-4">
              <li><strong>Be Detailed:</strong> Provide comprehensive descriptions of your idea for better analysis</li>
              <li><strong>Be Honest:</strong> Include challenges and limitations you’re aware of</li>
              <li><strong>Iterate:</strong> Validate multiple versions of your idea to refine it</li>
              <li><strong>Review Regularly:</strong> Re-validate your idea as market conditions change</li>
              <li><strong>Combine Insights:</strong> Use the analysis alongside your own research and expertise</li>
            </ul>
          </section>

          <section className="mb-12">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Account Management</h3>
            
            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Password Security</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                Keep your account secure by:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 space-y-2">
                <li>Using a strong, unique password</li>
                <li>Not sharing your account credentials</li>
                <li>Using the “Forgot Password” feature if you lose access</li>
              </ul>
            </div>

            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Data Privacy</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Your ideas and data are private. Only you can access your saved analyses. See our{' '}
                <Link href="/privacy" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                  Privacy Policy
                </Link>
                {' '}for more information.
              </p>
            </div>
          </section>

          <section className="mb-12">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">FAQ</h3>
            
            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">How accurate is the analysis?</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Our AI provides comprehensive analysis based on current market data and patterns. However, 
                it should be used as a tool to supplement, not replace, your own research and judgment.
              </p>
            </div>

            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Can I export my analysis?</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Currently, you can view and copy your analysis results. Export functionality is coming soon.
              </p>
            </div>

            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Is my idea kept confidential?</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Yes, your ideas are private and only accessible to you. We use your data solely for 
                providing the analysis service. See our Privacy Policy for details.
              </p>
            </div>

            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">How often can I validate ideas?</h4>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                You can validate unlimited ideas with your account. There are no restrictions on the 
                number of analyses you can run.
              </p>
            </div>
          </section>

          <section className="mb-12">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Support</h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Need help? Contact our support team at:
            </p>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Email: support@startupvalidator.com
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
