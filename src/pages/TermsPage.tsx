import { Building2, Landmark, Scale } from 'lucide-react';
import {
  BulletList,
  Callout,
  ContactCard,
  InfoTile,
  LegalLayout,
  SandboxFacts,
  type LegalSection,
} from '../assets/components/Layout/LegalLayout';
import { SANDBOX } from '../lib/sandbox';
import { usePageMeta } from '../lib/seo';

const sections: LegalSection[] = [
  {
    id: 'acceptance',
    title: 'Acceptance of terms & eligibility',
    content: (
      <>
        <p>
          By accessing, browsing, registering for, or using the <strong className="text-ink">Elevata Platform</strong> (via our web portal,
          mobile web, or APIs), you (&ldquo;User&rdquo;, &ldquo;SME&rdquo;, &ldquo;Financial Institution&rdquo;, or &ldquo;Borrower&rdquo;)
          agree to be legally bound by these Terms &amp; Conditions and our Privacy Policy.
        </p>
        <p>To be eligible to register an account on Elevata, you must:</p>
        <BulletList
          items={[
            'Be a registered business entity or sole proprietor authorized to conduct commercial operations under Rwandan law (RDB registration), or a licensed Financial Institution regulated by the National Bank of Rwanda (BNR).',
            'Be at least 18 years of age and possess full legal capacity to enter into binding commercial contracts.',
            'Provide accurate, genuine, and verifiable identification and business records during registration and Know-Your-Customer (KYC) onboarding.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'regulatory-sandbox',
    title: 'Regulatory sandbox status & associated risks',
    content: (
      <>
        <p>
          Elevata, developed by <strong className="text-ink">Voltale Ltd</strong>, has received a non-objection from the{' '}
          <strong className="text-ink">{SANDBOX.regulator}</strong> to participate in the BNR Regulatory Sandbox. The platform is being
          tested in a live environment under <strong className="text-ink">restricted and controlled parameters</strong>, for a limited testing
          period, within the {SANDBOX.category.toLowerCase()} category.
        </p>
        <SandboxFacts />
        <p className="font-medium text-ink">What this means for you:</p>
        <BulletList
          items={[
            <>
              Elevata is a product <strong className="text-ink">under sandbox testing</strong>. Participation in the sandbox is not a full BNR
              licence and is not an endorsement or guarantee by BNR of Elevata, its services, or any financing outcome.
            </>,
            'Features, eligibility rules, the number of participants, and the services available may be limited, changed, paused or withdrawn during the testing period, including at the request of BNR.',
            'BNR may suspend or revoke the sandbox approval. If testing ends, Elevata will notify you and follow the exit and customer-protection arrangements required by the Sandbox Regulation.',
            'Comprehensive KYC/CDD and AML/CFT checks are carried out when you register and continuously throughout the testing period.',
            'Loans and other financial products are provided only by participating licensed financial institutions, which remain responsible for their own credit decisions.',
            'Information about the testing (which may include data about your use of the platform) is reported to the BNR Sandbox Office as the Sandbox Regulation requires. See our Privacy Policy for details.',
          ]}
        />
        <Callout tone="warning">
          <p>
            <strong className="font-semibold">Your acknowledgement:</strong> By creating an account or using Elevata, you confirm that you
            have been informed that the platform is under BNR regulatory sandbox testing, and that you understand and accept the associated
            risks described above.
          </p>
        </Callout>
        <p>
          Questions about the sandbox programme can be sent to the BNR Sandbox Team at{' '}
          <a href={`mailto:${SANDBOX.contact}`} className="font-medium text-brand hover:underline">
            {SANDBOX.contact}
          </a>
          , or to Elevata using the contact details in section 10.
        </p>
      </>
    ),
  },
  {
    id: 'services',
    title: 'Scope of Elevata services',
    content: (
      <>
        <p>Elevata provides digital financial infrastructure and credit readiness tools, including:</p>
        <div className="grid gap-3 md:grid-cols-2">
          <InfoTile icon={Building2} title="SME financial books & ledger">
            Digital sales logging, inventory management, purchase journals, operating expense tracking, and automated balance sheet
            generation.
          </InfoTile>
          <InfoTile icon={Landmark} title="Credit opportunity hub & matching">
            Connecting verified businesses with commercial banks, microfinance institutions, and development funds offering working capital
            and asset financing.
          </InfoTile>
        </div>
      </>
    ),
  },
  {
    id: 'role',
    title: 'Role of Elevata as technology & credit readiness facilitator',
    content: (
      <Callout tone="info">
        <p>
          <strong className="font-semibold">Important:</strong> Elevata is a technology and business intelligence platform operated by
          Voltale Ltd. <strong className="font-semibold">Elevata is NOT a bank, primary credit provider, or financial institution.</strong>{' '}
          Elevata does not accept deposits, does not issue loans from its own balance sheet, and does not guarantee loan approval. Final
          underwriting, risk rating, interest rates, collateral requirements, and disbursement decisions remain at the independent discretion
          of the participating licensed Financial Institutions.
        </p>
      </Callout>
    ),
  },
  {
    id: 'accounts',
    title: 'User accounts, password security & geolocation',
    content: (
      <>
        <p>
          You are solely responsible for maintaining the confidentiality of your account credentials, login passwords, and two-factor
          authentication tokens. You agree to notify Elevata immediately of any unauthorized access or security breach.
        </p>
        <p>
          To ensure credit transparency and comply with collateral verification standards, Elevata requires business physical location
          coordinates (latitude and longitude). You warrant that the registered address and geolocation accurately reflect your actual
          commercial premises.
        </p>
      </>
    ),
  },
  {
    id: 'integrity',
    title: 'Truth in financial records & integrity',
    content: (
      <>
        <p>When entering sales, inventory transactions, and financial statements into Elevata:</p>
        <BulletList
          items={[
            'You warrant that all transaction records, cash flows, and uploaded compliance dossiers (tax clearance, bank statements) represent true and unmanipulated commercial activities.',
            'Submitting fraudulent financial records, falsified invoices, or fictitious turnover figures constitutes a material breach of these Terms and will result in immediate termination, blacklisting from participating institutions, and reporting to relevant Rwandan authorities (RDB, RIB).',
          ]}
        />
      </>
    ),
  },
  {
    id: 'consent',
    title: 'Consent to share dossier with credit institutions',
    content: (
      <>
        <p>
          When an SME voluntarily applies for a credit opportunity through the <strong className="text-ink">Opportunity Hub</strong>, you
          explicitly authorize Elevata to compile and transmit your <strong className="text-ink">Verified SME Readiness Dossier</strong>{' '}
          (business profile, historical turnover, inventory valuation, cashflow ratios, and contact details) to the underwriter of the
          designated financial institution for loan evaluation purposes.
        </p>
      </>
    ),
  },
  {
    id: 'ip',
    title: 'Intellectual property',
    content: (
      <p>
        All software, source code, user interfaces, algorithms, scoring engines, trademarks, and documentation comprising the Elevata Platform
        are the exclusive intellectual property of <strong className="text-ink">Voltale Ltd</strong> and its licensors, protected under
        Rwandan and international copyright and IP treaties.
      </p>
    ),
  },
  {
    id: 'law',
    title: 'Governing law & dispute resolution',
    content: (
      <p>
        These Terms and any dispute or claim arising out of or in connection with them shall be governed by the{' '}
        <strong className="text-ink">Laws of the Republic of Rwanda</strong>. Any dispute that cannot be resolved amicably through good-faith
        negotiation within thirty (30) days shall be submitted to the exclusive jurisdiction of the competent commercial courts of Kigali,
        Rwanda.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact & official notices',
    content: (
      <>
        <p>For legal inquiries, terms clarification, or formal communication, please contact:</p>
        <ContactCard
          heading="Elevata Legal & Compliance Department"
          lines={['Voltale Ltd (Elevata)', 'Kigali, Rwanda']}
          phones={['+250 791 689 396']}
          emails={['info@voltaleltd.com']}
        />
      </>
    ),
  },
];

export default function TermsPage() {
  usePageMeta({ title: 'Terms and Conditions', description: 'The terms for using Elevata, a Voltale Ltd platform tested under the BNR Regulatory Sandbox.', path: '/terms' });
  return (
    <LegalLayout
      badge={{ icon: Scale, label: 'Legally binding agreement' }}
      title="Terms & Conditions"
      description="Governing the use of Elevata financial intelligence, SME credit readiness, and institutional opportunity matching services."
      meta={[
        { label: 'Effective date', value: 'October 1, 2026' },
        { label: 'Operator', value: 'Voltale Ltd, Kigali, Rwanda' },
        { label: 'Applicable law', value: 'Republic of Rwanda' },
      ]}
      sections={sections}
      printLabel="Print terms"
      related={{ to: '/privacy', label: 'Read the Privacy Policy' }}
    />
  );
}
