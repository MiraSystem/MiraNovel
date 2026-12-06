import { Extension } from "@tiptap/core";
import { EditorState, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export interface FocusDimmingOptions {
  getFocusDimming: () => boolean;
}

interface FocusDimmingPluginState {
  decos: DecorationSet;
  activeFrom: number;
  activeTo: number;
  enabled: boolean;
}

function getActiveTextBlockRange(state: EditorState): { from: number; to: number } {
  const { $from } = state.selection;
  for (let d = $from.depth; d > 0; d--) {
    const node = $from.node(d);
    if (node.isTextblock) {
      return {
        from: $from.before(d),
        to: $from.after(d),
      };
    }
  }
  return { from: -1, to: -1 };
}

function computeFocusDimmingDecorations(
  state: EditorState,
  options: FocusDimmingOptions
): FocusDimmingPluginState {
  const enabled = options.getFocusDimming();
  if (!enabled) {
    return {
      decos: DecorationSet.empty,
      activeFrom: -1,
      activeTo: -1,
      enabled: false,
    };
  }

  const { from: selFrom, to: selTo } = state.selection;
  const decos: Decoration[] = [];
  const activeRange = getActiveTextBlockRange(state);

  // Rekursiv alle Textblöcke (auch verschachtelte Absätze in Listen oder Blockquotes) durchsuchen
  state.doc.descendants((node, pos) => {
    if (node.isTextblock) {
      const from = pos;
      const to = pos + node.nodeSize;

      // Ein Absatz gilt als aktiv, wenn er die Selektion schneidet oder dem aktiven Bereich entspricht
      const isCurrent =
        (from === activeRange.from && to === activeRange.to) ||
        (selFrom >= from && selFrom <= to) ||
        (selTo >= from && selTo <= to) ||
        (from >= selFrom && to <= selTo);

      if (isCurrent) {
        decos.push(
          Decoration.node(from, to, {
            class: "miranovel-focus-active",
          })
        );
      } else {
        decos.push(
          Decoration.node(from, to, {
            class: "miranovel-focus-dimmed",
          })
        );
      }
      return false; // Kinder des Textblocks (Inline-Knoten) müssen nicht weiter traversiert werden
    }
    return true; // Container-Knoten (Listen, Blockquotes etc.) betreten
  });

  return {
    decos: DecorationSet.create(state.doc, decos),
    activeFrom: activeRange.from,
    activeTo: activeRange.to,
    enabled: true,
  };
}

export const FocusDimmingExtension = Extension.create<FocusDimmingOptions>({
  name: "focusDimming",

  addOptions() {
    return {
      getFocusDimming: () => false,
    };
  },

  addProseMirrorPlugins() {
    const pluginKey = new PluginKey<FocusDimmingPluginState>("focusDimming");

    return [
      new Plugin<FocusDimmingPluginState>({
        key: pluginKey,
        state: {
          init: (_, state) => {
            return computeFocusDimmingDecorations(state, this.options);
          },
          apply: (tr, oldPluginState, _oldState, newState) => {
            const enabled = this.options.getFocusDimming();
            if (!enabled) {
              return {
                decos: DecorationSet.empty,
                activeFrom: -1,
                activeTo: -1,
                enabled: false,
              };
            }

            // Wenn sich nichts geändert hat und Einstellungen gleich geblieben sind:
            if (!tr.docChanged && !tr.selectionSet && !tr.getMeta("settingsRefresh")) {
              return oldPluginState;
            }

            // Wenn nur der Cursor innerhalb desselben aktiven Absatzes bewegt wurde:
            if (!tr.docChanged && !tr.getMeta("settingsRefresh") && oldPluginState?.enabled) {
              const currentActive = getActiveTextBlockRange(newState);
              if (
                currentActive.from === oldPluginState.activeFrom &&
                currentActive.to === oldPluginState.activeTo
              ) {
                return oldPluginState;
              }
            }

            return computeFocusDimmingDecorations(newState, this.options);
          },
        },
        props: {
          decorations: (state) => {
            return pluginKey.getState(state)?.decos ?? DecorationSet.empty;
          },
        },
      }),
    ];
  },
});
