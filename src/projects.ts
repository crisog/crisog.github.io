interface Project {
  name: string;
  url: string;
  description: string;
  destination: "Open site" | "GitHub" | "Railway";
  source?: string;
}

export const projects: Project[] = [
  {
    name: "daml.run",
    destination: "Open site",
    url: "https://daml.run",
    source: "https://github.com/crisog/daml",
    description:
      "Interactive playground to write Daml smart contracts in the browser and deploy them to a live Canton sandbox",
  },
  {
    name: "FFmpeg REST API",
    destination: "Railway",
    url: "https://railway.com/deploy/ffmpeg-rest-api?referralCode=crisog",
    source: "https://github.com/crisog/ffmpeg-rest",
    description:
      "REST API wrapping FFmpeg for media processing with Node.js, Hono, and BullMQ for async job processing",
  },
  {
    name: "Open Seer",
    destination: "GitHub",
    url: "https://github.com/crisog/openseer",
    description:
      "Self-hosted, horizontally scalable HTTP monitoring with a modern web interface",
  },
  {
    name: "pgcollector-ingest",
    destination: "GitHub",
    url: "https://github.com/crisog/pgcollector-ingest",
    description:
      "Ingest pganalyze PostgreSQL snapshots and expose them as Prometheus metrics",
  },
  {
    name: "Railway SDK",
    destination: "GitHub",
    url: "https://github.com/crisog/railway-sdk",
    description: "Lightweight TypeScript SDK for Railway.com",
  },
  {
    name: "Railway MCP Server",
    destination: "GitHub",
    url: "https://github.com/crisog/railway-mcp-server",
    description:
      "Unofficial Model Context Protocol server exposing Railway resources and automation tools to MCP clients",
  },
  {
    name: "PostgreSQL + PITR",
    destination: "Railway",
    url: "https://railway.com/deploy/postgresql-barman--1?referralCode=9m68fX&utm_medium=integration&utm_source=template&utm_campaign=generic",
    source: "https://github.com/crisog/barman-pg-docker",
    description:
      "Railway template that deploys PostgreSQL with Point-In-Time Recovery using Barman",
  },
  {
    name: "Postgres Migrator",
    destination: "Railway",
    url: "https://railway.com/deploy/postgres-migrator?referralCode=crisog",
    source: "https://github.com/crisog/postgres-migrator",
    description:
      "Migrate PostgreSQL databases using native pg_dump and pg_restore, with parallel restore and post-migration validation",
  },
  {
    name: "Buzz by Block",
    destination: "Railway",
    url: "https://railway.com/deploy/buzz-by-block",
    description:
      "Railway template that deploys Buzz, a self-hosted team communication platform built on Nostr with channels, threads, DMs, and AI agents",
  },
];
