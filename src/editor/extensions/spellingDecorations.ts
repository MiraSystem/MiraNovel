import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { lektoratApi } from "../../api/lektoratApi";
import { AnalyzeBlock, AnalyzeRequest, LektoratIssue } from "../../modules/lektorat/types";

export interface SpellCheckOptions {
  getEnabled: () => boolean;
  getLanguage: () => string;
  getProjectPath?: () => string | null;
  onContextMenu?: (issue: LektoratIssue, mousePos: { x: number; y: number }) => void;
}

interface SpellCheckState {
  decorations: DecorationSet;
  issues: LektoratIssue[];
  version: number;
}

export const SPELL_PLUGIN_KEY = new PluginKey<SpellCheckState>("zspellCheck");

let activeRequestId = 0;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export const SpellCheckExtension = Extension.create<SpellCheckOptions>({
  name: "zspellCheck",

  addOptions() {
    return {
      getEnabled: () => true,
      getLanguage: () => "de-DE",
      getProjectPath: () => null,
    };
  },

  addProseMirrorPlugins() {
    const options = this.options;

    return [
      new Plugin<SpellCheckState>({
        key: SPELL_PLUGIN_KEY,

        state: {
          init() {
            return {
              decorations: DecorationSet.empty,
              issues: [],
              version: 0,
            };
          },

          apply(tr, prevState) {
            const meta = tr.getMeta(SPELL_PLUGIN_KEY);
            if (meta) {
              return meta as SpellCheckState;
            }
            if (!tr.docChanged) {
              return prevState;
            }
            return {
              ...prevState,
              decorations: prevState.decorations.map(tr.mapping, tr.doc),
            };
          },
        },

        props: {
          decorations(state) {
            return SPELL_PLUGIN_KEY.getState(state)?.decorations ?? DecorationSet.empty;
          },
        },

        view(editorView) {
          const triggerAnalysis = () => {
            if (!options.getEnabled()) {
              const tr = editorView.state.tr.setMeta(SPELL_PLUGIN_KEY, {
                decorations: DecorationSet.empty,
                issues: [],
                version: Date.now(),
              });
              editorView.dispatch(tr);
              return;
            }

            const doc = editorView.state.doc;
            const blocks: AnalyzeBlock[] = [];
            const blockPositions: { id: string; from: number; to: number }[] = [];
            let blockIndex = 0;

            doc.descendants((node, pos) => {
              if (node.isBlock && node.isTextblock) {
                const text = node.textContent;
                const id = `b_${blockIndex++}`;
                blocks.push({
                  blockId: id,
                  version: 1,
                  text,
                });
                blockPositions.push({
                  id,
                  from: pos + 1,
                  to: pos + 1 + node.nodeSize - 2,
                });
              }
            });

            if (blocks.length === 0) {
              return;
            }

            const reqId = `spell_req_${++activeRequestId}`;
            const lang = options.getLanguage() || "de-DE";
            const projectDir = options.getProjectPath?.() || undefined;

            const req: AnalyzeRequest = {
              requestId: reqId,
              documentId: projectDir || "active_doc",
              projectDir,
              blocks,
              language: lang,
              checks: {
                spelling: true,
                grammar: true,
                style: false,
              },
            };

            lektoratApi
              .analyze(req)
              .then((res) => {
                if (res.requestId !== `spell_req_${activeRequestId}`) {
                  return; // Veraltete Antwort ignorieren
                }

                const decorations: Decoration[] = [];
                const blockMap = new Map(blockPositions.map((b) => [b.id, b.from]));

                for (const issue of res.issues) {
                  if (issue.category !== "spelling" && issue.category !== "grammar" && issue.category !== "punctuation") continue;
                  const cls = issue.category === "spelling" ? "miranovel-spell-error" : "miranovel-grammar-error";
                  const blockStart = blockMap.get(issue.blockId);
                  if (blockStart === undefined) continue;

                  const from = blockStart + issue.start;
                  const to = blockStart + issue.end;

                  if (from >= 0 && to <= editorView.state.doc.content.size && from < to) {
                    decorations.push(
                      Decoration.inline(from, to, {
                        class: cls,
                        "data-issue-id": issue.id,
                        "data-fingerprint": issue.fingerprint,
                        title: issue.message,
                      })
                    );
                  }
                }

                const decSet = DecorationSet.create(editorView.state.doc, decorations);
                const tr = editorView.state.tr.setMeta(SPELL_PLUGIN_KEY, {
                  decorations: decSet,
                  issues: res.issues,
                  version: Date.now(),
                });
                editorView.dispatch(tr);
              })
              .catch(() => {
                // Bei Fehler oder nicht lizenzierter Version Dekorationsset leeren
              });
          };

          triggerAnalysis();

          return {
            update(view, prevState) {
              if (!prevState.doc.eq(view.state.doc)) {
                if (debounceTimer) clearTimeout(debounceTimer);
                debounceTimer = setTimeout(triggerAnalysis, 400);
              }
            },
            destroy() {
              if (debounceTimer) clearTimeout(debounceTimer);
            },
          };
        },
      }),
    ];
  },
});
