export type Publication = {
  title: string;
  /** In publication order. The site owner is matched by surname and bolded. */
  authors: string[];
  venue: string;
  /** Volume / issue / pages / date, as a journal would print it. */
  where: string;
  year: string;
  /** Bare DOI. The card builds the doi.org link from it. None until the
      paper is out. */
  doi?: string;
  /** Accepted but not yet published: shown as "Accepted", with no DOI link. */
  status?: 'accepted';
  /** One line on the work's earlier life (where it was first presented). */
  history?: string;
  /** Open-access preprint, where one exists — IEEE Xplore is paywalled. */
  preprint?: string;
  tags: string[];
  blurb: string;
};

/* Newest first. An accepted paper is listed once, at its latest stage, with
   its earlier presentation as a line inside it rather than a second entry. */
export const publications: Publication[] = [
  {
    title:
      'An Explainable Machine Learning Approach and Provenance Registry for Real-Time Ransomware Detection in ICS',
    authors: ['Genova Mongalo'],
    venue: 'IEEE International Conference on Big Data',
    where: 'December 2026',
    year: '2026',
    status: 'accepted',
    history: 'First presented at IEEE Big Data 2024.',
    tags: ['Explainable ML', 'Ransomware Detection', 'ICS Security', 'Provenance'],
    blurb:
      'Detects ransomware inside industrial control systems, the computers that run power plants and water treatment: 99% accuracy telling malicious from benign, 91% naming the specific family.',
  },
  {
    title:
      'Securing Virtual Reality Experiences: Unveiling and Tackling Cybersickness Attacks With Explainable AI',
    authors: [
      'Ripan Kumar Kundu',
      'Matthew Denton',
      'Genova Mongalo',
      'Prasad Calyam',
      'Khaza Anuarul Hoque',
    ],
    venue: 'IEEE Transactions on Dependable and Secure Computing',
    where: 'vol. 22, no. 6, pp. 6040–6057',
    year: '2025',
    doi: '10.1109/TDSC.2025.3579969',
    preprint: 'https://arxiv.org/abs/2503.13419',
    tags: ['Adversarial ML', 'Explainable AI', 'Virtual Reality', 'Security', 'Deep Learning'],
    blurb:
      "In VR, a deep-learning model decides when to step in against cybersickness, so a change to its input too small for the wearer to notice can switch that help off. The paper introduces this attack and an explainable-AI defense that catches it and restores the right mitigation, tested on two public datasets and a VR roller coaster with a user study.",
  },
];

/** IEEE-style citation line, the form you would paste into a reference list. */
export function cite(p: Publication): string {
  const initialled = p.authors.map((a) => {
    const parts = a.split(' ');
    const surname = parts.pop();
    return `${parts.map((n) => `${n[0]}.`).join(' ')} ${surname}`;
  });
  const authors =
    initialled.length > 1
      ? `${initialled.slice(0, -1).join(', ')} and ${initialled.at(-1)}`
      : initialled[0];

  return p.doi
    ? `${authors}, "${p.title}," ${p.venue}, ${p.where}, ${p.year}, doi: ${p.doi}.`
    : `${authors}, "${p.title}," ${p.venue}, ${p.where}${p.status === 'accepted' ? ' (accepted)' : ''}.`;
}
