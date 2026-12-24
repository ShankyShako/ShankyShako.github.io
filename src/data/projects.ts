/* In the order the filter shows them. 'Georgia Tech' marks coursework, whose
   repos must stay private under the academic-honesty policy. */
export const areas = [
  'Machine learning', 'Reinforcement learning', 'Web', 'Graphics', 'Georgia Tech',
] as const;
export type Area = (typeof areas)[number];

export type Project = {
  title: string;
  /** Public repo. Absent for coursework, which must not be published. */
  href?: string;
  years: string;
  blurb: string;
  tags: string[];
  /** What the Projects page filters by. A handful of buckets, unlike `tags`,
      which name each project's own tools. */
  areas?: Area[];
  /** Internal route of a dedicated page for this project. */
  page?: string;
  /** Given room at the top of the Projects page; everything else is an index row. */
  featured?: true;
  /** Folder under public/ holding this project's turntable video and 3D model; shown when its row opens. */
  media?: { folder: string; label: string };
};

export const projects: Project[] = [
  {
    title: 'LegacyScribe: On-Device Dictation for macOS',
    featured: true,
    href: 'https://github.com/ShankyShako/LegacyScribe',
    page: '/LegacyScribe',
    years: '2026',
    tags: ['Swift', 'SwiftUI', 'Speech Recognition', 'MLX', 'LLMs'],
    areas: ['Machine learning'],
    blurb:
      "A Mac dictation app I use all day: hold a key, talk, and the text lands in whatever app has focus. It's built in SwiftUI on Kit Langton's open-source Hex, with on-device speech recognition that gets 5.3% word error rate on my voice and an optional LLM pass that turns a ramble into a prompt for a coding agent.",
  },
  {
    title: 'CheckpointKC: Homelessness Resource Map',
    featured: true,
    href: 'https://www.checkpointkc.com/',
    years: '2025',
    tags: ['React', 'Leaflet', 'Node.js', 'Express', 'Geospatial'],
    areas: ['Web'],
    blurb:
      "A live map of food, shelter, clothing, and medical help from local organizations like Care Beyond, so someone with nowhere to sleep tonight can find the nearest shelter from a library computer. Search by address or ZIP; only verified organizations can post.",
  },
  {
    title: 'Unbound Family Portal',
    featured: true,
    years: '2024',
    tags: ['ASP.NET Razor', 'Microsoft Azure', 'C#', 'Low-Bandwidth Web', 'Access Control'],
    areas: ['Web'],
    blurb:
      "The portal where Unbound's sponsors and families around the world write to each other, often over connections that are slow and drop out. I led the security and permissions logic that keeps each letter, many of them from children, between the people it was written for, across thousands of families.",
  },
  {
    title: 'AWS DeepRacer: Reward Shaping',
    years: '2026',
    tags: ['Reinforcement Learning', 'TD3', 'Reward Shaping', 'Docker', 'Simulation'],
    areas: ['Machine learning', 'Reinforcement learning', 'Georgia Tech'],
    blurb:
      "A reinforcement-learning agent that drives a simulated 1/18-scale car, trained locally in Docker with TD3. The algorithm is off the shelf; I shaped the reward by hand, because a bad one gives you a car that drives smoothly and never finishes a lap.",
  },
  {
    title: 'LunarLander: Continuous Control Study',
    years: '2026',
    tags: ['Reinforcement Learning', 'PyTorch', 'TD3', 'Gymnasium', 'Weights & Biases'],
    areas: ['Machine learning', 'Reinforcement learning', 'Georgia Tech'],
    blurb:
      "Five reinforcement-learning algorithms compared on Gymnasium's LunarLanderContinuous, where two thrusters trade landing stability against fuel. Includes a hyperparameter sweep and an architecture experiment on the TD3 actor-critic.",
  },
  {
    title: 'Overcooked: Cooperative Multi-Agent RL',
    years: '2026',
    tags: ['Reinforcement Learning', 'PPO', 'Multi-Agent', 'Python'],
    areas: ['Machine learning', 'Reinforcement learning', 'Georgia Tech'],
    blurb:
      "PPO agents that learn to cook together in a cramped kitchen, where the reward only arrives once a soup goes out the door. I trained them by self-play, then tested how each one holds up next to a partner it never trained with.",
  },
  {
    title: 'Classical AI Algorithm Suite',
    years: '2026',
    tags: ['Python', 'Search', 'Bayesian Networks', 'HMM', 'Expectation Maximization'],
    areas: ['Machine learning', 'Georgia Tech'],
    blurb:
      "Six assignments with every core algorithm written from scratch. They cover A* search over the Atlanta road network, alpha-beta game play, Bayesian networks, random forests, image segmentation by expectation-maximization, and hidden Markov models for sign recognition.",
  },
  {
    title: 'Recursive Ray Tracer',
    years: '2025',
    tags: ['Java', 'Computer Graphics', 'Rendering'],
    areas: ['Graphics', 'Georgia Tech'],
    blurb:
      "A Java ray tracer built up from the intersection math to Phong shading, shadow rays, recursive reflection, and moving surfaces. A bounding-volume hierarchy lets scenes render in something short of forever.",
  },
  {
    title: 'Implicit Surface Hand',
    years: '2026',
    tags: ['Computer Graphics', 'Rendering'],
    areas: ['Graphics', 'Georgia Tech'],
    media: { folder: '/files/implicit-hand/', label: 'a raised hand with a spring of rings at its fingertip' },
    blurb:
      "A raised hand with a spring of rings spinning off its fingertip, modeled entirely as an implicit surface. Spheres, capsules, and ellipsoids blend into one connected skin, and Marching Cubes turns the result into a triangle mesh.",
  },
  {
    title: 'Federated Blockchain: Model Registry',
    href: 'https://github.com/ShankyShako/Federated-BlockChain',
    years: '2025–2026',
    tags: ['Solidity', 'React', 'IPFS', 'Hardhat', 'Web3'],
    areas: ['Machine learning', 'Web'],
    blurb:
      "An Ethereum registry for sharing and auditing machine-learning models without putting the weights on-chain. Solidity contracts record each model's IPFS address, including the ransomware classifier from my research, and a React front end registers new ones through MetaMask.",
  },
];

export const research: Project[] = [
  {
    title: 'Ransomware Detection for Critical Infrastructures',
    href: 'https://github.com/ShankyShako/RansomWare-Detection-Models',
    years: '2024–2026',
    tags: ['PyTorch', 'ALBERT', 'RoBERTa', 'CNN', 'Security'],
    blurb:
      "Compares a DNN, a 1-D CNN, and RoBERTa- and ALBERT-style transformers at spotting ransomware from Windows API calls, aimed at the systems that run power plants and water treatment. Cutting about 31,000 features to the 1,000 most informative helped reach about 98% accuracy on binary detection; telling rare families apart is still the hard part.",
  },
  {
    title: 'Dysarthria Speech Understanding: Heterogeneous Multi-Task Learning',
    years: '2026',
    tags: ['PyTorch', 'Whisper', 'wav2vec2', 'Multi-Task Learning', 'Speech', 'Clinical ML'],
    blurb:
      "Speech recognition trained on healthy speakers collapses on dysarthric speech, and many stroke patients who need it can't type either. This system transcribes a patient's speech for their care team and scores intelligibility and severity from the same recording. Across 43 speakers, each held out in turn, Whisper's encoder beat wav2vec2 on both scores, but its errors read as fluent English where wav2vec2's are visibly broken. A Georgia Tech project with Team LEGACY: I built the speech-recognition evaluation, the severity parser, and the Whisper experiments, and ran the full 43-speaker test.",
  },
  {
    title: 'Cognitive-Load-Aware Conversational Design',
    years: '2025',
    tags: ['Cognitive Science', 'LLM', 'HCI', 'Design Analysis'],
    blurb:
      "Reads a deployed clinical chat agent's interface and dialogue against four cognitive-science frameworks, from cognitive load theory to Levelt's model of speech production. A design analysis, with no human subjects or participant data.",
  },
];
