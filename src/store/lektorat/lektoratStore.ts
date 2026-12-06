import * as React from "react";
import {
  lektoratApi,
  LektoratIssue,
  AnalyzeRequest,
  LektoratStatus,
} from "../../api/lektoratApi";

export interface LegacyLektoratRequest {
  text: string;
  language?: string | null;
  checkSpelling?: boolean;
  checkGrammar?: boolean;
  checkStyle?: boolean;
}

export type AnyLektoratRequest = AnalyzeRequest | LegacyLektoratRequest;

interface LektoratStoreState {
  status: LektoratStatus | null;
  issues: LektoratIssue[];
  isAnalyzing: boolean;
  lastError: string | null;
  loadStatus: () => Promise<void>;
  analyze: (req: AnyLektoratRequest) => Promise<void>;
  clearIssues: () => void;
}

async function loadStatus() {
  try {
    const status = await lektoratApi.getStatus();
    globalState = { ...globalState, status, lastError: null };
    notify();
  } catch (e: unknown) {
    globalState = { ...globalState, lastError: String(e) };
    notify();
  }
}

async function analyze(rawReq: AnyLektoratRequest) {
  globalState = { ...globalState, isAnalyzing: true, lastError: null };
  notify();
  try {
    const req = normalizeRequest(rawReq);
    const res = await lektoratApi.analyze(req);
    globalState = { ...globalState, issues: res.issues, isAnalyzing: false };
    notify();
  } catch (e: unknown) {
    globalState = { ...globalState, lastError: String(e), isAnalyzing: false };
    notify();
  }
}

function clearIssues() {
  globalState = { ...globalState, issues: [] };
  notify();
}

let globalState: LektoratStoreState = {
  status: null,
  issues: [],
  isAnalyzing: false,
  lastError: null,
  loadStatus,
  analyze,
  clearIssues,
};

const listeners = new Set<() => void>();

function notify() {
  for (const l of listeners) l();
}

function normalizeRequest(req: AnyLektoratRequest): AnalyzeRequest {
  if ("blocks" in req && Array.isArray(req.blocks)) {
    return req as AnalyzeRequest;
  }
  const legacy = req as LegacyLektoratRequest;
  return {
    requestId: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}`,
    documentId: "current",
    blocks: [
      {
        blockId: "b0",
        version: 1,
        text: legacy.text,
      },
    ],
    language: legacy.language || "de-DE",
    checks: {
      spelling: Boolean(legacy.checkSpelling),
      grammar: Boolean(legacy.checkGrammar),
      style: legacy.checkStyle !== false,
    },
  };
}

export function useLektoratStore(): LektoratStoreState {
  const [, forceUpdate] = React.useState(0);

  React.useEffect(() => {
    const update = () => forceUpdate((n) => n + 1);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  return {
    status: globalState.status,
    issues: globalState.issues,
    isAnalyzing: globalState.isAnalyzing,
    lastError: globalState.lastError,
    loadStatus,
    analyze,
    clearIssues,
  };
}
