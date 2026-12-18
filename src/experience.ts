export const experience = [
  {
    company: "Send",
    role: "Software Engineer",
    period: "March 2026 - Present",
    paragraphs: [
      "At Send, a neobank offering virtual banking accounts, multi-signature wallets, an AMM, bridging, and lending, I work across the Canton Network's technical stack and lead development of Asset Relayer, a decentralized cross-chain protocol for bidirectional asset transfers between Base and Canton, working closely with Canton topology, decentralized parties, and the DA Utility Registry where assets are issued.",
      "I've built daml.run, an interactive playground where developers write Daml smart contracts in the browser and deploy them to a live Canton sandbox, and written its documentation guide taking new developers from basic contract modeling through authorization and multi-party workflows.",
      "I've also revamped Send's self-custodial accounts stack and integrated onramp/offramp partners and KYC providers into the platform, and I represent Send in the Canton Community Tech Partners program.",
    ],
  },
  {
    company: "Rápido Tickets",
    role: "Co-Founder & DevOps Engineer",
    period: "January 2025 - Present",
    paragraphs: [
      "At Rápido Tickets, I built the production infrastructure from scratch for an event ticketing platform handling payments. I led the effort to achieve PCI DSS V4.0 SAQ D certification for secure credit card processing, implementing required security controls and operational procedures.",
      "Implemented comprehensive CI/CD pipelines, monitoring, and alerting infrastructure for production observability. I manage databases, debug production issues, and maintain system reliability across multiple services and integrations.",
    ],
  },
  {
    company: "Moni",
    role: "Software Engineer, Backend / Infra",
    period: "October 2025 - March 2026",
    paragraphs: [
      "At Moni, I led the end-to-end delivery of the Moni Card, a Visa credit card program, including the integrations required for card operations and KYC verification. The team was recognized by a key partner as the fastest in our program tier to reach production at the time.",
      "I also integrated debit card payment processing and ACH push capabilities, expanding Moni's payments infrastructure and backend financial operations.",
      "Additionally, I built Terraform-based infrastructure for a production-ready financial operations deployment on GCP, enabling secure private connectivity between services.",
    ],
  },
  {
    company: "Stateless Solutions",
    role: "Principal Software Engineer, Backend",
    period: "July 2023 - November 2024",
    paragraphs: [
      "At Stateless Solutions, I led a team of 3 backend engineers & our Gateway and Service API platform, enabling seamless integration of verified RPC data from network nodes for developers.",
      "I developed a pseudo-stateless client leveraging cryptographic attestations and Merkle proofs for Ethereum state validation without local storage. I built custom ethers.js and viem integrations, including a verifiable RPC transport, and led development of the Stateless CLI.",
      "Enhanced system observability using OpenTelemetry, Prometheus, and Grafana, while managing GCP infrastructure for our backend services.",
    ],
  },
  {
    company: "Pocket Network Inc.",
    role: "Software Engineer, Backend",
    period: "August 2021 - July 2023",
    githubUrl: "https://github.com/pokt-foundation",
    githubName: "Pocket Network",
    paragraphs: [
      "At Pocket Network, I maintained Portal API V1 and led the creation of Portal API V2, a full Go rewrite delivered from specification to production.",
      "Portal API V2 handled peak loads of 2 billion requests per day on a fraction of V1's compute and cost, with lower latency under the same benchmark conditions.",
      "I also strengthened the platform through distributed regional architecture, improved observability, and logging and caching optimizations.",
      "Additionally, I became a key internal expert on Pocket Protocol and Ethereum, advocated for fairer and more transparent reward distribution, and led exchange integrations that expanded $POKT to 5+ exchanges including KuCoin, Gate, and Okcoin.",
    ],
  },
];
