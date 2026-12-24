/**
 * The roles, newest first.
 *
 * `blurb` is the prose form: it feeds the chat bot's prompt
 * (bot/build-context.mjs) and the timeline that mobile and reduced-motion
 * visitors get. `short`/`tagline`/`bullets` are the same facts cut for the
 * desktop deck, where a card is a card and 1,000 characters of paragraph does
 * not fit on one. Keeping both means the deck can be redesigned without
 * touching what the bot says.
 *
 * `org` is the identity key — anchors.ts, entities.ts and the six deep links in
 * bot/links.generated.json all derive from it. Renaming one breaks those.
 */
export type Logo = {
  src: string;
  alt: string;
};

export type Role = {
  org: string;
  title: string;
  date: string;
  blurb: string;
  /** Card-width label. The full `org` runs to 60+ characters. */
  short?: string;
  tagline?: string;
  bullets?: string[];
  /** Institution then programme. One is fine; the lockup centres either way. */
  logos?: Logo[];
  /** The organisation's own site. The org name links to it. */
  href?: string;
};

export const experience: Role[] = [
  {
    org: 'Geometry NeuroScience',
    href: 'https://ghw.care',
    title: 'Founding AI/ML Product Engineer',
    date: 'September 2025 – Present',
    blurb:
      "Founding engineer on a clinical mobility platform, from MVP to production. I own the architecture and the sprint cycle. I ported clinically validated mobility tests to a production iOS app, within a fraction of a percent of the clinical reference, and wrote the on-device biomarker signal processing in Swift, plus the app that collects its validation data. I also built a self-hosted clinical LLM assistant that looks up patient context and peer-reviewed evidence and streams answers in under a second.",
    short: 'Geometry NeuroScience',
    tagline: 'A clinical mobility platform, MVP to production.',
    bullets: [
      'Ported clinically validated mobility assessments to a production iOS app, matching the clinical reference to within a fraction of a percent.',
      'Built the on-device biomarker signal-processing pipeline in Swift, plus the data-collection app behind the labeled validation sets.',
      'Shipped a self-hosted clinical LLM assistant that streams in under a second. I own the architecture and the sprint cycle.',
    ],
    logos: [{ src: '/image/experience/geometry.png', alt: 'Geometry NeuroScience' }],

  },
  {
    org: 'AFRL Sensors Directorate Internship Program, University of Dayton',
    title: 'Federal AI/ML Engineer Contractor',
    date: 'May 2025 – August 2025',
    blurb:
      "Built generative models for AFRL and DoD priorities, so a CNN could recognize real objects after training on generated data alone. My game-theoretic approach to GAN training raised the classifier's accuracy 50 percentage points over the baseline. I also adapted state-of-the-art PyTorch classifiers to imaging modalities they weren't designed for, running the jobs in parallel on Slurm.",
    short: 'AFRL Sensors Directorate',
    tagline: 'A classifier trained on generated images, tested on real ones.',
    bullets: [
      'Built generative models that let a CNN recognize real objects after training on generated data alone, through transfer learning.',
      'Adapted state-of-the-art PyTorch classifiers to imaging modalities they were not built for, and ran the jobs in parallel on Slurm.',
      'Worked out a game-theoretic approach to GAN training that raised downstream accuracy 50 points over baseline.',
    ],
    logos: [
      { src: '/image/experience/afrl_word_mark.png', alt: 'Air Force Research Laboratory' },
      { src: '/image/experience/afrl.png', alt: 'Air Force Research Laboratory' },
    ],
  },
  {
    org: 'NSF REU AI-Empowered Cybersecurity, University of Missouri Kansas City',
    title: 'AI/ML Engineer Intern',
    date: 'June 2024 – December 2024',
    blurb:
      "Built a transformer-based model that detects ransomware inside industrial control systems: 99% accuracy telling malicious from benign, 91% naming the specific family. I presented it at IEEE Big Data 2024 as the sole author, with mentor guidance, and the paper was accepted for IEEE Big Data 2026.",
    short: 'NSF REU: AI-Empowered Cybersecurity',
    tagline: 'Ransomware detection for the systems that run power and water.',
    bullets: [
      'Built a transformer-based model that detects ransomware inside industrial control systems.',
      '99% accuracy on binary classification, 91% on family classification.',
      'Presented at IEEE Big Data 2024 as sole author; paper accepted for IEEE Big Data 2026.',
    ],
    logos: [
      { src: '/image/experience/nsf.png', alt: 'National Science Foundation' },
      { src: '/image/experience/UMKC_logo.png', alt: 'University of Missouri Kansas City' },
    ],
  },
  {
    org: 'NSF REU in Consumer Networking, University of Missouri Columbia',
    title: 'Research Intern',
    date: 'May 2023 – July 2023',
    blurb:
      "Built a transformer that predicts cybersickness severity on a 1 to 10 scale, at 85% accuracy. The lab's work carried into a 2025 paper I co-authored in IEEE Transactions on Dependable and Secure Computing, on attacks against cybersickness detectors and an explainable-AI defense.",
    short: 'NSF REU: Consumer Networking',
    tagline: 'Predicting how sick a VR headset is making someone.',
    bullets: [
      'Transformer model predicting cybersickness severity on a 1 to 10 scale, at 85% accuracy.',
      'Carried into a co-authored IEEE Transactions on Dependable and Secure Computing paper (2025).',
      'The paper shows how to attack cybersickness detection models, then defends them with explainable AI.',
    ],
    logos: [
      { src: '/image/experience/nsf.png', alt: 'National Science Foundation' },
      { src: '/image/experience/mizzou.png', alt: 'University of Missouri Columbia' },
    ],
  },
  {
    org: 'NASA Missouri Space Grant Consortium',
    title: 'Research Intern',
    date: 'December 2021 – April 2022',
    blurb:
      "Simulated space-bound transmissions for a NASA-funded study of which frequency bands hold up under which conditions. Built an interactive tool that shows transmission strength and recommends a frequency for the conditions you enter.",
    short: 'NASA Missouri Space Grant',
    tagline: 'Which frequencies survive the trip up.',
    bullets: [
      'Simulated space-bound transmissions for a NASA-funded study of signal propagation.',
      'Worked out which frequency bands hold up in which conditions.',
      'Built an interactive tool that shows transmission strength and recommends a frequency for the conditions you enter.',
    ],
    logos: [
      { src: '/image/experience/nasa.png', alt: 'NASA' },
      { src: '/image/experience/mosgc.png', alt: 'Missouri Space Grant Consortium' },
    ],
  },
  {
    org: 'SPCN - 2020 and IEEE Brain Initiative BDBC Conference, Taiwan',
    title: 'Web Master',
    date: 'August 2020 – September 2020',
    blurb:
      "Built and ran the website for the 5th International Symposium on Audio and Video Signal Processing in the Context of Neurotechnology, which ran remotely across several countries.",
    short: 'SPCN 2020 · IEEE Brain Initiative',
    tagline: 'The site the 5th neurotechnology symposium ran on.',
    bullets: [
      'Built and ran the site for the 5th International Symposium on Audio and Video Signal Processing in the Context of Neurotechnology.',
      'Kept announcements current while the conference ran remotely across several countries.',
    ],
    logos: [
      { src: '/image/experience/ieee-brain.png', alt: 'IEEE Brain Initiative' },
      { src: '/image/experience/spcn.png', alt: 'SPCN 2020' },
    ],
  },
];
