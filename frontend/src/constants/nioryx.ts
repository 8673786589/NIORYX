
import type { RiskLevel } from "../types/api";

export const NIORYX_BRAND = {
  name: "NIORYX",
  owner: "Vinay Konda Reddy Goluguri",
  organization: "AVYRNEX LABS",
  description: "Financial Fraud Intelligence Platform",
  tagline: "Real-Time Financial Fraud Detection",
};

export const RISK_LEVELS: RiskLevel[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
];

export const DEFAULT_PAGE_SIZE = 100;

export const API_ENDPOINTS = {
  login: "/auth/login",
  currentUser: "/auth/me",
  transactions: "/api/v1/transactions",
  databaseHealth: "/api/v1/health/database",
};
