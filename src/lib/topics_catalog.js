/**
 * Indexable finance, accounting, markets, and macroeconomics topic hubs backed
 * directly by the 732 sourced MCQs in db/seed-ncert.json (OpenStax, DECA, GSEB, ECO120).
 */

export const FINANCE_TOPICS_META = [
  {
    slug: 'financial-accounting',
    label: 'Financial Accounting & Trial Balance',
    fundamentalSlug: 'accountancy',
    subject: 'Accounting',
    questionCount: 196,
    topicMatchers: ['Financial Accounting'],
    summary:
      '196 sourced financial accounting MCQs covering double-entry bookkeeping, accrual vs cash accounting, journal entries, ledgers, depreciation, and trial balance errors.',
    concepts: [
      'Accounting Equation: Assets = Liabilities + Owner Equity',
      'Accrual Basis Revenue Recognition & Matching Principle',
      'Debit/Credit Normal Balances for Assets, Liabilities, Revenue & Expenses',
      'Trial Balance Adjustments, Prepaid Expenses & Accrued Revenues',
    ],
    faqs: [
      {
        q: 'What Financial Accounting topics are tested in Finance Quest?',
        a: 'This topic bank includes 196 OpenStax and GSEB accounting MCQs spanning GAAP fundamentals, double-entry journalizing, adjusting entries, depreciation, and trial balance preparation.',
      },
      {
        q: 'Can anyone practice Financial Accounting here without paying or creating an account?',
        a: 'Yes. All 196 Financial Accounting MCQs are 100% free with sourced explanations and earn a database-verified certificate at 40%+ accuracy.',
      },
    ],
  },
  {
    slug: 'balance-sheet',
    label: 'Balance Sheet, Assets & Liabilities',
    fundamentalSlug: 'accountancy',
    subject: 'Accounting',
    questionCount: 144,
    topicMatchers: ['Balance Sheet'],
    summary:
      '144 Balance Sheet MCQs testing current vs non-current assets, liabilities, shareholder equity, reserves, provisions, and financial position classification.',
    concepts: [
      'Current Assets vs Property, Plant & Equipment (Fixed Assets)',
      'Share Capital, Retained Earnings & Reserves vs Provisions',
      'Working Capital Liquidity & Short-Term Obligations',
      'Intangible Assets, Goodwill & Contingent Liability Disclosure',
    ],
    faqs: [
      {
        q: 'How many Balance Sheet questions are in Finance Quest?',
        a: 'Finance Quest contains 144 sourced Balance Sheet classification and statement-of-financial-position questions.',
      },
      {
        q: 'What does the Balance Sheet quiz focus on?',
        a: 'Identifying asset, liability, capital, reserve, and adjusting entry treatment across classified balance sheets and final accounts.',
      },
    ],
  },
  {
    slug: 'profit-and-loss',
    label: 'Profit & Loss Statement & Earnings',
    fundamentalSlug: 'accountancy',
    subject: 'Accounting',
    questionCount: 94,
    topicMatchers: ['Profit and Loss'],
    summary:
      '94 Profit & Loss (Income Statement) MCQs on operating expenses, indirect incomes, bad-debt provisions, net profit calculation, and closing entries.',
    concepts: [
      'Gross Profit Transfers vs Indirect Operating Expenses',
      'Allowance for Doubtful Accounts & Bad Debt Adjustments',
      'Operating Income, Non-Operating Gains & Net Profit Margin',
      'Closing Entries from Income Statement to Retained Earnings/Capital',
    ],
    faqs: [
      {
        q: 'How many Profit & Loss questions are included?',
        a: '94 sourced Income Statement and Profit & Loss Account MCQs with step-by-step explanations after every round.',
      },
      {
        q: 'How does the Income Statement differ from the Balance Sheet?',
        a: 'The Profit & Loss Statement measures revenues and expenses over an accounting period, whereas the Balance Sheet reports assets, liabilities, and equity at a specific point in time.',
      },
    ],
  },
  {
    slug: 'trading-and-final-accounts',
    label: 'Trading Account, COGS & Final Accounts',
    fundamentalSlug: 'accountancy',
    subject: 'Accounting',
    questionCount: 19,
    topicMatchers: [
      'Trading Account',
      'Trading Account/Balance Sheet',
      'Final Accounts',
      'Trading Account/Profit and Loss',
    ],
    summary:
      '19 Trading Account and Final Accounts MCQs on Cost of Goods Sold (COGS), closing inventory valuation, carriage inwards, and gross profit calculation.',
    concepts: [
      'Cost of Goods Sold (COGS) = Opening Stock + Net Purchases + Direct Expenses − Closing Stock',
      'Direct vs Indirect Expenses Classification',
      'Closing Stock Valuation Rule (Lower of Cost or Net Realizable Value)',
    ],
    faqs: [
      {
        q: 'What does Trading Account practice cover?',
        a: '19 targeted MCQs on COGS, direct manufacturing/freight costs, inventory adjustments, and gross margin derivation in final accounts.',
      },
      {
        q: 'Are Final Accounts MCQs part of Accountancy rounds?',
        a: 'Yes — Accountancy rounds draw across all 453 Financial Accounting, Balance Sheet, Profit & Loss, and Trading Account questions.',
      },
    ],
  },
  {
    slug: 'money-and-banking',
    label: 'Money Supply, Credit Multiplier & Central Banking',
    fundamentalSlug: 'money-and-banking',
    subject: 'Macroeconomics & Banking',
    questionCount: 64,
    topicMatchers: ['money and banking'],
    summary:
      '64 Money & Banking MCQs covering M1–M4 monetary aggregates, commercial bank deposit creation, credit multiplier (1/LRR), and central bank monetary policy.',
    concepts: [
      'M1 Narrow Money (Currency + Demand Deposits + Other Central Bank Deposits)',
      'Credit / Money Multiplier = 1 / Legal Reserve Ratio (LRR)',
      'Repo Rate, Reverse Repo Rate, Cash Reserve Ratio (CRR) & SLR',
      'Open Market Operations (OMO) & Bank Rate Policy Instruments',
    ],
    faqs: [
      {
        q: 'What Money & Banking concepts appear on Finance Quest?',
        a: '64 MCQs covering commercial bank credit creation, money multiplier math, liquidity ratios (CRR/SLR), repo rates, and central bank stabilization tools.',
      },
      {
        q: 'What is the Money Multiplier formula?',
        a: 'Credit or Money Multiplier equals 1 divided by the Legal Reserve Ratio (1 / LRR), multiplying initial high-powered reserves into total deposit expansion.',
      },
    ],
  },
  {
    slug: 'government-budget',
    label: 'Government Budget, Fiscal Deficit & Public Finance',
    fundamentalSlug: 'government-budget-and-open-economy',
    subject: 'Macroeconomics & Fiscal Policy',
    questionCount: 62,
    topicMatchers: ['government budget and the economy'],
    summary:
      '62 Public Finance and Government Budget MCQs testing direct vs indirect taxes, revenue vs capital expenditure, and revenue, fiscal, and primary deficit equations.',
    concepts: [
      'Revenue Deficit = Revenue Expenditure − Revenue Receipts',
      'Fiscal Deficit = Total Expenditure − Total Receipts (excluding borrowings)',
      'Primary Deficit = Fiscal Deficit − Interest Payments',
      'Progressive Direct Taxes vs Indirect Taxation & Budget Objectives',
    ],
    faqs: [
      {
        q: 'What is the difference between Fiscal Deficit and Primary Deficit?',
        a: 'Fiscal deficit reflects total government borrowing requirements, while primary deficit subtracts prior-debt interest payments to isolate current fiscal policy borrowing.',
      },
      {
        q: 'How many Government Budget questions are available?',
        a: '62 Government Budget & Public Finance MCQs grouped inside the 100-question Government Budget & Open Economy fundamental.',
      },
    ],
  },
  {
    slug: 'open-economy-macroeconomics',
    label: 'Balance of Payments, Forex & Open Economy Macro',
    fundamentalSlug: 'government-budget-and-open-economy',
    subject: 'International Finance',
    questionCount: 38,
    topicMatchers: ['open economy macroeconomics'],
    summary:
      '38 International Finance and Open Economy MCQs on Current vs Capital Account Balance of Payments (BoP), currency depreciation/appreciation, and managed floating FX.',
    concepts: [
      'Current Account (Goods, Services, Net Transfers) vs Capital Account',
      'Autonomous vs Accommodating Balance of Payments Items',
      'Fixed, Flexible & Managed Floating Foreign Exchange Regimes',
      'Impact of Currency Depreciation vs Appreciation on Net Exports',
    ],
    faqs: [
      {
        q: 'What does the Open Economy Macroeconomics quiz test?',
        a: '38 international finance questions on Balance of Payments accounting, current vs capital account flows, and exchange rate determination.',
      },
      {
        q: 'Where do these macroeconomics questions come from?',
        a: 'Questions draw from MIT-licensed ECO120 Macro Revision MCQs and GSEB/DECA open question banks stored with attribution in Cloudflare D1.',
      },
    ],
  },
  {
    slug: 'financial-management',
    label: 'Corporate Financial Management & Capital Structure',
    fundamentalSlug: 'financial-management',
    subject: 'Corporate Finance',
    questionCount: 55,
    topicMatchers: ['financial management'],
    summary:
      '55 Corporate Finance MCQs covering capital budgeting (investment decisions), debt-equity capital structure, Trading on Equity, Interest Coverage Ratio, and working capital.',
    concepts: [
      'Wealth Maximization Objective vs Profit Maximization',
      'Trading on Equity & Financial Leverage (EPS impact when ROI > Cost of Debt)',
      'Dividend Policy Stability vs Retained Growth Financing',
      'Operating Cycle, Inventory Turnover & Working Capital Determinants',
    ],
    faqs: [
      {
        q: 'Which Corporate Financial Management concepts are covered?',
        a: '55 sourced MCQs examining capital budgeting, optimal debt-equity mix, leverage risk, dividend payout choices, and fixed/working capital planning.',
      },
      {
        q: 'When does Trading on Equity increase Earnings Per Share (EPS)?',
        a: 'Favorable financial leverage raises EPS when Return on Investment (ROI) exceeds the pre-tax interest rate on debt.',
      },
    ],
  },
  {
    slug: 'financial-markets',
    label: 'Financial Markets, Money Markets & SEBI Regulation',
    fundamentalSlug: 'financial-markets',
    subject: 'Capital Markets',
    questionCount: 60,
    topicMatchers: ['financial markets'],
    summary:
      '60 Financial Markets MCQs on Treasury Bills, Commercial Paper, Call Money, primary IPO floatation vs secondary exchanges, Demat accounts, and SEBI investor protection.',
    concepts: [
      'Money Market Instruments: T-Bills, Commercial Paper (CP), Certificates of Deposit (CD) & Call Money',
      'Primary IPO Issue Methods (Offer for Sale, e-IPO, Rights Issue) vs Secondary Exchanges',
      'Dematerialization (NSDL/CDSL) & Rolling Settlement Cycles',
      'SEBI Regulatory, Protective (Insider Trading Bans) & Developmental Functions',
    ],
    faqs: [
      {
        q: 'What Financial Markets topics are in Finance Quest?',
        a: '60 MCQs spanning short-term money market instruments, IPO capital raising, stock market settlement, and securities regulation.',
      },
      {
        q: 'Can students earn a verified certificate in Financial Markets?',
        a: 'Yes — complete any 10, 15, or 20 question round in Financial Markets with 40%+ accuracy to unlock a D1-verified certificate at /verify/:id.',
      },
    ],
  },
];

export const FINANCE_FORMULAS = [
  {
    title: 'Fundamental Accounting Equation',
    formula: 'Assets = Liabilities + Equity (Capital)',
    domain: 'Financial Accounting',
    topicSlug: 'financial-accounting',
    note: 'Every double-entry transaction preserves equality across assets, liabilities, and owner equity.',
  },
  {
    title: 'Cost of Goods Sold (COGS)',
    formula: 'COGS = Opening Inventory + Net Purchases + Direct Expenses − Closing Inventory',
    domain: 'Trading & Final Accounts',
    topicSlug: 'trading-and-final-accounts',
    note: 'Subtracted from Net Sales in the Trading Account to obtain Gross Profit.',
  },
  {
    title: 'Net Working Capital',
    formula: 'Working Capital = Current Assets − Current Liabilities',
    domain: 'Corporate Financial Management',
    topicSlug: 'financial-management',
    note: 'Positive net working capital funds day-to-day inventory and receivables over the operating cycle.',
  },
  {
    title: 'Current Ratio (Short-Term Solvency)',
    formula: 'Current Ratio = Current Assets ÷ Current Liabilities',
    domain: 'Balance Sheet & Financial Ratios',
    topicSlug: 'balance-sheet',
    note: 'Measures whether short-term liquid assets cover obligations due within 12 months.',
  },
  {
    title: 'Commercial Bank Credit Multiplier',
    formula: 'Money Multiplier = 1 ÷ Legal Reserve Ratio (LRR)',
    domain: 'Money & Banking',
    topicSlug: 'money-and-banking',
    note: 'Determines total credit/deposit expansion generated from an initial change in primary bank reserves.',
  },
  {
    title: 'Fiscal Deficit & Primary Deficit',
    formula: 'Fiscal Deficit = Total Expenditure − Total Non-Debt Receipts; Primary Deficit = Fiscal Deficit − Interest Payments',
    domain: 'Government Budget & Public Finance',
    topicSlug: 'government-budget',
    note: 'Isolates total borrowing needs and excludes historical debt-service interest obligations.',
  },
  {
    title: 'Balance of Payments Identity',
    formula: 'Current Account Balance + Capital & Financial Account + Official Reserve Change = 0',
    domain: 'Open Economy Macroeconomics',
    topicSlug: 'open-economy-macroeconomics',
    note: 'Under double-entry international accounting, deficits in autonomous current transactions require financing.',
  },
  {
    title: 'Interest Coverage Ratio (ICR)',
    formula: 'ICR = Earnings Before Interest & Taxes (EBIT) ÷ Interest Expense',
    domain: 'Corporate Financial Management',
    topicSlug: 'financial-management',
    note: 'Quantifies debt-service safety before using financial leverage (Trading on Equity).',
  },
];

export function findFinanceTopicMeta(slug) {
  return FINANCE_TOPICS_META.find((item) => item.slug === slug) || null;
}
