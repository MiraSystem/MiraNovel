/**
 * Kompilierungs- und Export-Typdefinitionen für MiraNovel.
 *
 * Zentraler Ort für SectionType, Export-Layouts, Presets und Ergebnisstrukturen.
 */

export type SectionType =
  | "book_title"
  | "front_matter"
  | "chapter"
  | "scene"
  | "back_matter";

export type TargetFormat =
  | "html_preview"
  | "markdown"
  | "epub3"
  | "typst_pdf"
  | "docx_normseite"
  | "rtf";

export type CompilePreset =
  | "normseite"
  | "paperback_kdp"
  | "ebook_epub"
  | "clean_markdown"
  | "rtf_manuscript";

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface CompileMetadata {
  title: string;
  subtitle?: string;
  author: string;
  publisher?: string;
  language: string;
  isbn?: string;
  year?: string;
}

export interface SectionLayout {
  section_type: SectionType;
  prefix_template: string;
  include_title: boolean;
  include_body: boolean;
  page_break_before: boolean;
  heading_level?: HeadingLevel;
  separator?: string | null;
  custom_css_class?: string;
}

export interface CompileOptions {
  format: TargetFormat;
  preset: CompilePreset;
  metadata: CompileMetadata;
  filter_included_only: boolean;
  excluded_node_ids: string[];
  scene_separator: string;
  section_layouts?: Record<string, SectionLayout>;
  page_size?: "A4" | "A5" | "B5" | "Letter" | "Custom" | string;
}

export interface CompileIssue {
  nodeId?: string;
  message: string;
  level: "warning" | "error";
}

export interface CompileResult {
  total_words: number;
  estimated_pages: number;
  sections_count: number;
  preview_html: string;
  raw_content?: string;
  pageSize?: string;
  outputPath?: string;
  errors?: CompileIssue[];
  warnings?: string[];
}
