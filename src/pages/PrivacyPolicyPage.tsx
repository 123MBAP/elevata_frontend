import { Database, FileCheck, Lock, ShieldCheck, Users } from 'lucide-react';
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
    id: 'commitment',
    title: 'Commitment to data privacy',
    content: (
      <p>
        At <strong className="text-ink">Elevata</strong> (operated by <strong className="text-ink">Voltale Ltd</strong>), we treat the
        confidentiality and security of our users&rsquo; financial and personal data as our highest priority. This policy sets out how we
        collect, handle, and protect your data in compliance with{' '}
        <strong className="text-ink">Law N° 058/2021 of 13/10/2021 relating to the protection of personal data and privacy in Rwanda</strong>.
      </p>
    ),
  },
  {
    id: 'regulatory-sandbox',
    title: 'Regulatory sandbox testing & your data',
    content: (
      <>
        <p>
          Elevata is currently being tested in the <strong className="text-ink">{SANDBOX.regulator} Regulatory Sandbox</strong>, in a live
          environment under restricted and controlled parameters. This affects how some of your data is processed during the testing period:
        </p>
        <SandboxFacts />
        <BulletList
          items={[
            <>
              <strong className="text-ink">Reporting to BNR:</strong> as required by the Sandbox Regulation, Elevata reports on the testing to
              the BNR Sandbox Office. These reports may include information about platform activity, applications, complaints and outcomes.
              Where possible, this information is aggregated or anonymised.
            </>,
            <>
              <strong className="text-ink">KYC/CDD and AML/CFT checks:</strong> your identity and business information are verified when you
              register and monitored throughout the testing period, as required by the sandbox conditions.
            </>,
            <>
              <strong className="text-ink">Data protection registration:</strong> as a sandbox condition, Voltale Ltd must hold a Data
              Controller Registration Certificate from the National Cyber Security Authority (NCSA) and comply with all applicable data
              protection and privacy requirements.
            </>,
            <>
              <strong className="text-ink">If testing ends:</strong> your data will continue to be protected under this policy, and you will
              be told how to access, export, or request deletion of your records.
            </>,
          ]}
        />
        <Callout tone="warning">
          <p>
            Participation in the sandbox is not a full BNR licence and is not an endorsement of Elevata by BNR. Please read section 2 of our
            Terms &amp; Conditions for the risks associated with sandbox testing.
          </p>
        </Callout>
      </>
    ),
  },
  {
    id: 'collection',
    title: 'Categories of information we collect',
    content: (
      <>
        <p>We collect only the data needed to deliver our accounting intelligence, credit scoring, and financing matching services:</p>
        <div className="grid gap-3 md:grid-cols-2">
          <InfoTile icon={Users} title="Identification & contact data">
            Full name, national ID or passport details, email address, verified phone numbers, and physical business location coordinates
            (latitude and longitude).
          </InfoTile>
          <InfoTile icon={Database} title="Business & entity records">
            RDB enterprise registration name, Tax Identification Number (TIN), business category, operating sector, province, district, sector,
            and village.
          </InfoTile>
          <InfoTile icon={FileCheck} title="Financial ledger & accounting records">
            Daily sales logs, purchasing journals, stock intake values, operating expense records, and system-calculated financial ratios
            (DSCR, operating margins).
          </InfoTile>
          <InfoTile icon={Lock} title="Credit dossiers & uploaded documents">
            Official bank statements, tax clearance certificates (RRA), financial statements, and supporting compliance documentation uploaded
            by the borrower.
          </InfoTile>
        </div>
      </>
    ),
  },
  {
    id: 'purpose',
    title: 'Purpose of data processing',
    content: (
      <>
        <p>Elevata processes your information solely for the following lawful purposes:</p>
        <BulletList
          items={[
            <>
              <strong className="text-ink">Ledger &amp; financial analytics:</strong> generating profit &amp; loss statements, balance sheets,
              and cash flow projections for your enterprise.
            </>,
            <>
              <strong className="text-ink">Credit readiness scoring:</strong> evaluating eligibility against loan and grant opportunities
              published by regulated financial institutions.
            </>,
            <>
              <strong className="text-ink">Financing facilitation:</strong> packaging verified applicant dossiers for institutional credit
              committee review when you submit an application.
            </>,
            <>
              <strong className="text-ink">Regulatory &amp; AML compliance:</strong> fulfilling anti-money laundering (AML), combating the
              financing of terrorism (CFT), Know-Your-Customer (KYC) and BNR sandbox reporting requirements.
            </>,
          ]}
        />
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Strict confidentiality & controlled sharing',
    content: (
      <Callout tone="success">
        <p>
          <strong className="font-semibold">We never sell your data.</strong> Elevata does not sell, rent, monetize, or disclose your financial
          records to advertisers or third-party marketing brokers under any circumstances.
        </p>
        <p>
          <strong className="font-semibold">Institutional sharing by explicit consent only.</strong> Your financial ledgers and credit dossiers
          are shared with licensed credit institutions (commercial banks, MFIs, SACCOs) only when you apply for a specific credit product.
          Information required by law or by BNR sandbox supervision is shared with the relevant authorities.
        </p>
      </Callout>
    ),
  },
  {
    id: 'security',
    title: 'Data security & encryption standards',
    content: (
      <>
        <p>We apply technical and organizational safeguards to protect your data:</p>
        <BulletList
          items={[
            <>
              <strong className="text-ink">Encryption in transit:</strong> all traffic is protected by HTTPS (TLS 1.2 or higher).
            </>,
            <>
              <strong className="text-ink">Encryption at rest:</strong> our hosted database and document storage providers encrypt stored
              data (AES-256).
            </>,
            <>
              <strong className="text-ink">Access control:</strong> role-based access control, so each user sees only the data their role
              allows; financial institutions are approved before they can access the platform, and they only see the records of
              businesses that applied to them. Passwords are stored as one-way hashes.
            </>,
          ]}
        />
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights under Rwandan law',
    content: (
      <>
        <p>Under Rwandan data protection law you have the following rights:</p>
        <BulletList
          items={[
            <>
              <strong className="text-ink">Right to access:</strong> inspect and export your transaction history, personal data, and credit
              submissions at any time.
            </>,
            <>
              <strong className="text-ink">Right to rectification:</strong> update inaccurate business information or request correction of
              misstated records.
            </>,
            <>
              <strong className="text-ink">Right to erasure:</strong> subject to mandatory retention periods under tax, banking and sandbox
              regulations, you may request deletion of your account.
            </>,
            <>
              <strong className="text-ink">Right to data portability:</strong> download your accounting reports (P&amp;L, balance sheet) in CSV
              or PDF to share with your chosen advisors.
            </>,
          ]}
        />
      </>
    ),
  },
  {
    id: 'dpo',
    title: 'Data Protection Officer (DPO) contact',
    content: (
      <>
        <p>To exercise your rights, report privacy concerns, or submit a data inquiry:</p>
        <ContactCard
          heading="Office of the Data Protection Officer"
          lines={['Voltale Ltd (Elevata)', 'Kigali, Rwanda']}
          phones={['+250 791 689 396']}
          emails={['info@voltaleltd.com']}
        />
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
  usePageMeta({ title: 'Privacy Policy', description: 'How Elevata and Voltale Ltd collect, use and protect personal and business data.', path: '/privacy' });
  return (
    <LegalLayout
      badge={{ icon: ShieldCheck, label: 'Rwandan Data Protection Law N° 058/2021' }}
      title="Privacy & Data Protection Policy"
      description="How Elevata collects, stores, processes, and safeguards personal, business, and financial records."
      meta={[
        { label: 'Last updated', value: 'December 6, 2026' },
        { label: 'Data controller', value: 'Voltale Ltd, Kigali, Rwanda' },
        { label: 'Supervisory authority', value: 'NCSA Rwanda' },
      ]}
      sections={sections}
      printLabel="Print policy"
      related={{ to: '/terms', label: 'Read the Terms & Conditions' }}
    />
  );
}
