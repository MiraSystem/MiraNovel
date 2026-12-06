import { Extension, InputRule, Mark } from "@tiptap/core";

/**
 * CriticMarkup-Erweiterung für MiraNovel.
 *
 * Unterstützt die standardmäßige CriticMarkup-Syntax sowie Pandoc-Fußnoten:
 *   {++Einfügung++}    -> <ins class="critic-ins">
 *   {--Löschung--}     -> <del class="critic-del">
 *   {>>Kommentar<<}    -> <span class="critic-comment">
 *   {==Hervorhebung==} -> <mark class="critic-highlight">
 *   [^1]               -> <sup class="critic-footnote">
 */

export interface CriticMarkupOptions {
  getCriticMarkup: () => boolean;
}

export const CriticInsertion = Mark.create({
  name: "criticInsertion",
  parseHTML() {
    return [
      { tag: "ins" },
      { tag: 'span[data-critic="ins"]' },
      { tag: "span.critic-ins" },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ["ins", { class: "critic-ins", "data-critic": "ins", ...HTMLAttributes }, 0];
  },
});

export const CriticDeletion = Mark.create({
  name: "criticDeletion",
  parseHTML() {
    return [
      { tag: "del" },
      { tag: 'span[data-critic="del"]' },
      { tag: "span.critic-del" },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ["del", { class: "critic-del", "data-critic": "del", ...HTMLAttributes }, 0];
  },
});

export const CriticComment = Mark.create({
  name: "criticComment",
  parseHTML() {
    return [
      { tag: "span.critic-comment" },
      { tag: 'span[data-critic="comment"]' },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      {
        class: "critic-comment",
        "data-critic": "comment",
        title: "Kritik-Kommentar",
        ...HTMLAttributes,
      },
      0,
    ];
  },
});

export const CriticHighlight = Mark.create({
  name: "criticHighlight",
  parseHTML() {
    return [
      { tag: "mark" },
      { tag: 'span[data-critic="highlight"]' },
      { tag: "span.critic-highlight" },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ["mark", { class: "critic-highlight", "data-critic": "highlight", ...HTMLAttributes }, 0];
  },
});

export const CriticFootnote = Mark.create({
  name: "criticFootnote",
  parseHTML() {
    return [
      { tag: "sup.critic-footnote" },
      { tag: 'sup[data-critic="footnote"]' },
      { tag: "sup" },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "sup",
      {
        class: "critic-footnote",
        "data-critic": "footnote",
        title: "Fußnote",
        ...HTMLAttributes,
      },
      0,
    ];
  },
});

export const CriticMarkupExtension = Extension.create<CriticMarkupOptions>({
  name: "criticMarkup",

  addOptions() {
    return {
      getCriticMarkup: () => true,
    };
  },

  addExtensions() {
    return [
      CriticInsertion,
      CriticDeletion,
      CriticComment,
      CriticHighlight,
      CriticFootnote,
    ];
  },

  addInputRules() {
    const getMode = () => this.options.getCriticMarkup();

    // {++Einfügung++} -> Text mit "criticInsertion"-Markierung
    const insertion = new InputRule({
      find: /\{(\+\+)([^{}]+)(\+\+)\}$/,
      handler: ({ state, range, match }) => {
        if (!getMode()) return;
        const text = match[2];
        const markType = state.schema.marks.criticInsertion || state.schema.marks.ins;
        if (!markType || !text) return;
        const node = state.schema.text(text, [markType.create()]);
        state.tr.replaceWith(range.from, range.to, node);
      },
    });

    // {--Löschung--} -> Text mit "criticDeletion"-Markierung
    const deletion = new InputRule({
      find: /\{(\-\-)([^{}]+)(\-\-)\}$/,
      handler: ({ state, range, match }) => {
        if (!getMode()) return;
        const text = match[2];
        const markType = state.schema.marks.criticDeletion || state.schema.marks.del;
        if (!markType || !text) return;
        const node = state.schema.text(text, [markType.create()]);
        state.tr.replaceWith(range.from, range.to, node);
      },
    });

    // {>>Kommentar<<} -> Kommentartext mit "criticComment"-Markierung
    const comment = new InputRule({
      find: /\{(\>\>)([^{}]+)(\<\<)\}$/,
      handler: ({ state, range, match }) => {
        if (!getMode()) return;
        const text = match[2];
        const markType = state.schema.marks.criticComment;
        if (!markType || !text) return;
        const node = state.schema.text(text, [markType.create()]);
        state.tr.replaceWith(range.from, range.to, node);
      },
    });

    // {==Hervorhebung==} -> Text mit "criticHighlight"-Markierung
    const highlight = new InputRule({
      find: /\{(\=\=)([^{}]+)(\=\=)\}$/,
      handler: ({ state, range, match }) => {
        if (!getMode()) return;
        const text = match[2];
        const markType = state.schema.marks.criticHighlight;
        if (!markType || !text) return;
        const node = state.schema.text(text, [markType.create()]);
        state.tr.replaceWith(range.from, range.to, node);
      },
    });

    // Pandoc-Fußnotenmarker [^1] -> hochgestellte Ziffer mit "criticFootnote"-Markierung
    const footnote = new InputRule({
      find: /\[\^(\d+)\]$/,
      handler: ({ state, range, match }) => {
        if (!getMode()) return;
        const num = match[1];
        const markType = state.schema.marks.criticFootnote || state.schema.marks.superscript;
        if (!markType || !num) return;
        const node = state.schema.text(num, [markType.create()]);
        state.tr.replaceWith(range.from, range.to, node);
      },
    });

    return [insertion, deletion, comment, highlight, footnote];
  },
});
