import { BinderNode } from "../../types/project";

const ROOT_IDS = new Set(["n_res", "n_research"]);

/** Der Recherche-Hauptordner bekommt einen festen, nicht umbenennbaren Titel. */
export function isResearchRoot(node: BinderNode): boolean {
  if (ROOT_IDS.has(node.id)) return true;
  return !node.parentId && /recherche|notiz|research/i.test(node.title);
}
