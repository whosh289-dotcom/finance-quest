export const TOTAL_NCERT_QUESTIONS = 732;

export const FUNDAMENTALS_META = [
  {
    slug: 'accountancy',
    label: 'Accountancy',
    subject: 'Accountancy',
    questionCount: 453,
    summary:
      '453 Class 12 Accountancy MCQs covering Financial Accounting, Trading Account, Profit & Loss statements, Balance Sheet classification, and final accounts adjustments.',
    subtopics: [
      'Financial Accounting principles and double-entry conventions',
      'Balance Sheet asset, liability, reserve, and capital classification',
      'Trading Account gross profit and cost of goods sold calculations',
      'Profit & Loss Account adjustments, provisions, and net profit treatment',
    ],
    faqs: [
      {
        q: 'How many Accountancy questions are in Finance Quest?',
        a: 'Finance Quest includes 453 sourced Class 12 Accountancy questions spanning Financial Accounting (196), Balance Sheet (144), Profit and Loss (94), and Trading Account topics.',
      },
      {
        q: 'What is the pass mark and round size for Accountancy rounds?',
        a: 'Every Accountancy round uses 10, 15, or 20 questions. Correct answers leave your personal rotation until the bank is covered, and scoring 40% or higher unlocks a database-verified certificate.',
      },
    ],
  },
  {
    slug: 'money-and-banking',
    label: 'Money & Banking',
    subject: 'Economics',
    questionCount: 64,
    summary:
      '64 Class 12 Macroeconomics MCQs on money supply (M1–M4), commercial bank credit creation, the money multiplier, and Reserve Bank of India monetary policy instruments.',
    subtopics: [
      'Money supply measures (M1, currency with public, demand deposits)',
      'Commercial banks and credit multiplier formula (1 / LRR)',
      'Central bank functions and quantitative vs qualitative credit control',
      'Repo rate, reverse repo, CRR, SLR, and open market operations',
    ],
    faqs: [
      {
        q: 'What Money & Banking concepts are tested in Finance Quest?',
        a: 'Rounds cover 64 Class 12 Macroeconomics questions on high-powered money, demand deposits, credit creation via LRR, repo/CRR/SLR policy levers, and central bank functions.',
      },
      {
        q: 'Are explanations shown after completing a Money & Banking quiz?',
        a: 'Yes. After submitting a 10, 15, or 20 question round, every item displays its full sourced explanation and license attribution.',
      },
    ],
  },
  {
    slug: 'government-budget-and-open-economy',
    label: 'Government Budget & Open Economy',
    subject: 'Economics',
    questionCount: 100,
    summary:
      '100 Class 12 Macroeconomics MCQs on revenue vs capital receipts and expenditure, fiscal and primary deficits, Balance of Payments (BoP), and foreign exchange determination.',
    subtopics: [
      'Revenue budget vs capital budget classification and non-tax receipts',
      'Fiscal deficit, primary deficit, and revenue deficit formulas',
      'Balance of Payments current account vs capital account transactions',
      'Managed floating, flexible vs fixed exchange rates, and currency appreciation',
    ],
    faqs: [
      {
        q: 'How many Government Budget & Open Economy questions are in the bank?',
        a: 'This fundamental combines 62 Government Budget and the Economy MCQs and 38 Open Economy Macroeconomics MCQs (100 questions total) for Class 12 commerce students.',
      },
      {
        q: 'How do fiscal deficit and primary deficit differ in Class 12 Economics?',
        a: 'Fiscal deficit equals total expenditure minus total receipts excluding borrowings, whereas primary deficit equals fiscal deficit minus interest payments.',
      },
    ],
  },
  {
    slug: 'financial-management',
    label: 'Financial Management',
    subject: 'Business Studies',
    questionCount: 55,
    summary:
      '55 Class 12 Business Studies MCQs on wealth maximization, financing vs dividend decisions, capital structure leverage (trading on equity), and working capital planning.',
    subtopics: [
      'Investment (capital budgeting), financing, and dividend decisions',
      'Debt-equity capital structure mix and Trading on Equity (EPS vs EBIT)',
      'Interest Coverage Ratio, cost of debt, and financial risk vs business risk',
      'Fixed capital vs working capital determinants and operating cycle length',
    ],
    faqs: [
      {
        q: 'Which Class 12 Financial Management topics appear in Finance Quest?',
        a: 'The 55-question Financial Management fundamental tests capital budgeting, capital structure leverage, dividend policy determinants, and working capital factors.',
      },
      {
        q: 'Who built Finance Quest Class 12 Commerce Quiz?',
        a: 'Finance Quest (finance-quest.pages.dev) was built by student developer Bhavik Sakarkar using openly licensed commerce question banks hosted on Cloudflare Pages and D1.',
      },
    ],
  },
  {
    slug: 'financial-markets',
    label: 'Financial Markets',
    subject: 'Business Studies',
    questionCount: 60,
    summary:
      '60 Class 12 Business Studies MCQs covering money market instruments (Treasury Bills, Commercial Paper, Call Money), primary vs secondary capital markets, demat accounts, and SEBI regulation.',
    subtopics: [
      'Money market instruments: T-Bills, Commercial Paper, Certificate of Deposit, Call Money',
      'Primary market IPO floatation methods vs secondary stock exchange trading',
      'NSDL/CDSL dematerialisation, T+1/T+2 rolling settlement, and depository participants',
      'SEBI protective, regulatory, and developmental functions against insider trading',
    ],
    faqs: [
      {
        q: 'What does the Financial Markets quiz cover?',
        a: '60 Class 12 Business Studies questions covering Treasury Bills, Commercial Paper, Call Money, IPOs, stock exchange settlement, and SEBI market regulation.',
      },
      {
        q: 'Can I earn a verified certificate on a single fundamental?',
        a: 'Yes. Scoring 40% or higher on any 10, 15, or 20 question round unlocks a database-verified Finance Quest certificate verifiable at /verify/:id.',
      },
    ],
  },
];

export function findFundamentalMeta(slug) {
  return FUNDAMENTALS_META.find((item) => item.slug === slug) || null;
}
