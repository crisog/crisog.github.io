interface Project {
  name: string;
  url: string;
  description: string;
  number: string;
  primaryIcon?: "railway" | "globe";
  secondaryUrl?: string;
  secondaryLabel?: string;
}

export const projects: Project[] = [
  {
    number: "01",
    name: "daml.run",
    url: "https://daml.run",
    primaryIcon: "globe",
    secondaryUrl: "https://github.com/crisog/daml",
    secondaryLabel: "GitHub",
    description: "Interactive playground to write Daml smart contracts in the browser and deploy them to a live Canton sandbox",
  },
  {
    number: "02",
    name: "FFmpeg REST API",
    url: "https://railway.com/deploy/ffmpeg-rest-api?referralCode=crisog",
    secondaryUrl: "https://github.com/crisog/ffmpeg-rest",
    secondaryLabel: "GitHub",
    description: "REST API wrapping FFmpeg for media processing with Node.js, Hono, and BullMQ for async job processing",
  },
  {
    number: "03",
    name: "Open Seer",
    url: "https://github.com/crisog/openseer",
    description: "Self-hosted, horizontally scalable HTTP monitoring with a modern web interface",
  },
  {
    number: "04",
    name: "pgcollector-ingest",
    url: "https://github.com/crisog/pgcollector-ingest",
    description: "Ingest pganalyze PostgreSQL snapshots and expose them as Prometheus metrics",
  },
  {
    number: "05",
    name: "Railway SDK",
    url: "https://github.com/crisog/railway-sdk",
    description: "Lightweight TypeScript SDK for Railway.com",
  },
  {
    number: "06",
    name: "Railway MCP Server",
    url: "https://github.com/crisog/railway-mcp-server",
    description: "Unofficial Model Context Protocol server exposing Railway resources and automation tools to MCP clients",
  },
  {
    number: "07",
    name: "PostgreSQL + PITR",
    url: "https://railway.com/deploy/postgresql-barman--1?referralCode=9m68fX&utm_medium=integration&utm_source=template&utm_campaign=generic",
    secondaryUrl: "https://github.com/crisog/barman-pg-docker",
    secondaryLabel: "GitHub",
    description: "Railway template that deploys PostgreSQL with Point-In-Time Recovery using Barman",
  },
  {
    number: "08",
    name: "Postgres Migrator",
    url: "https://railway.com/deploy/postgres-migrator?referralCode=crisog",
    secondaryUrl: "https://github.com/crisog/postgres-migrator",
    secondaryLabel: "GitHub",
    description: "Migrate PostgreSQL databases using native pg_dump and pg_restore, with parallel restore and post-migration validation",
  },
  {
    number: "09",
    name: "Buzz by Block",
    url: "https://railway.com/deploy/buzz-by-block",
    primaryIcon: "railway",
    description: "Railway template that deploys Buzz, a self-hosted team communication platform built on Nostr with channels, threads, DMs, and AI agents",
  },
];
