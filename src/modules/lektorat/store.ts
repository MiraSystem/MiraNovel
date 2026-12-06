import { useState, useEffect } from "react";
import { lektoratApi } from "./api";
import {
  AnalyzeRequest,
  AnalyzeResponse,
  LektoratIssue,
  LektoratStatus,
} from "./types";

interface LektoratState {
  status: LektoratStatus | null;
  loading: boolean;
  isAnalyzing: boolean;
  issues: LektoratIssue[];
  error: string | null;
}

let globalState: LektoratState = {
  status: null,
  loading: false,
  isAnalyzing: false,
  issues: [],
  error: null,
};

const listeners = new Set<(s: LektoratState) => void>();

function notify() {
  for (const listener of listeners) {
    listener(globalState);
  }
}

export const lektoratStore = {
  getState(): LektoratState {
    return globalState;
  },

  async fetchStatus(): Promise<void> {
    globalState = { ...globalState, loading: true };
    notify();
    try {
      const status = await lektoratApi.getStatus();
      globalState = { ...globalState, status, loading: false, error: null };
    } catch (e: unknown) {
      globalState = { ...globalState, loading: false, error: String(e) };
    }
    notify();
  },

  async analyze(request: AnalyzeRequest): Promise<AnalyzeResponse> {
    globalState = { ...globalState, isAnalyzing: true };
    notify();
    try {
      const res = await lektoratApi.analyze(request);
      globalState = { ...globalState, issues: res.issues, isAnalyzing: false };
      notify();
      return res;
    } catch (e: unknown) {
      globalState = { ...globalState, isAnalyzing: false, error: String(e) };
      notify();
      throw e;
    }
  },

  clearIssues(): void {
    globalState = { ...globalState, issues: [] };
    notify();
  },
};

export function useLektoratStore() {
  const [state, setState] = useState<LektoratState>(globalState);

  useEffect(() => {
    listeners.add(setState);
    if (!globalState.status && !globalState.loading) {
      void lektoratStore.fetchStatus();
    }
    return () => {
      listeners.delete(setState);
    };
  }, []);

  return {
    ...state,
    fetchStatus: () => lektoratStore.fetchStatus(),
    analyze: (req: AnalyzeRequest) => lektoratStore.analyze(req),
    clearIssues: () => lektoratStore.clearIssues(),
  };
}
