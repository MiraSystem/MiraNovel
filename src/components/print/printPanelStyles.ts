import { PrintSettings } from "../../types/print";

export type UpdatePrintSetting = <K extends keyof PrintSettings>(key: K, value: PrintSettings[K]) => void;

export const SECTION_TITLE = "flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100";
export const SELECT =
  "w-full p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500";
export const SMALL_LABEL = "text-[10px] text-slate-400 block mb-0.5";
