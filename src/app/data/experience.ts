export interface ExperienceItem {
  period: string;
  company: string;
  location: string;
  title: string;
  summary: string;
  highlights: string[];
}

export const experiences: ExperienceItem[] = [
  {
    period: 'May 2024 - Current',
    company: 'Triumph Financial',
    location: 'Dallas, TX',
    title: 'Data Analyst',
    summary: 'Builds AI-powered workflows and leads AI enablement across payments, marketing, and growth analytics.',
    highlights: [
      'Led AI adoption across the analytics team, training analysts and leadership on Claude, agentic workflows, and AI-assisted development.',
      'Built workflows using Claude, MCP integrations, and custom skills connected to Snowflake, Power BI, and enterprise tools.',
      'Migrated 30+ Power BI reports using AI-assisted workflows, roughly tripling Snowflake migration throughput and teaching analysts to replicate the approach.',
      'Advanced marketing analytics and attribution modeling to inform campaign and advertising investment decisions.',
      'Applied predictive modeling and customer segmentation to identify high-propensity users, contributing to instant payments adoption growth from a few hundred to 12,000+ active users.',
    ],
  },
  {
    period: 'Jan 2023 - May 2024',
    company: 'Marcus Thomas',
    location: 'Cleveland, OH',
    title: 'Data Analyst',
    summary: 'Supported client-facing analytics across campaign reporting, customer insights, and dashboard strategy.',
    highlights: [
      'Analyzed digital marketing performance and customer behavior across client accounts to improve campaign targeting, engagement, and ROI.',
      'Developed reporting frameworks and interactive dashboards to monitor marketing KPIs and inform messaging and budget decisions.',
    ],
  },
  {
    period: 'Sept 2021 - Nov 2022',
    company: 'Grant Thornton',
    location: 'Cincinnati, OH',
    title: 'Auditor',
    summary: 'Built a foundation in financial reporting, controls, and data integrity.',
    highlights: [
      'Analyzed financial and operational data to validate reporting accuracy, identify anomalies, and assess data reliability.',
      'Evaluated internal controls and business processes and worked with clients to strengthen reporting integrity and compliance.',
    ],
  },
];
