import { ResearchProfile } from "../../types/entityProfiles";

export interface CitationLabels {
  pages: string;
  accessed: string;
  isbnOrRef: string;
}

const clean = (value?: string): string => (value ?? "").trim();
const stripTrailingDots = (value: string): string => value.replace(/\.+$/, "");
/** "S. 142–158" → "142–158", damit nicht "S. S. 142" entsteht. */
const stripPagePrefix = (value: string): string => value.replace(/^(s\.|seiten?|pp?\.)\s*/i, "");
const DOI_PATTERN = /^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)?10\./i;

export function formatCitation(profile: ResearchProfile, title: string, labels: CitationLabels): string {
  const author = stripTrailingDots(clean(profile.authorOrOrigin));
  const year = clean(profile.publicationDate);
  const cleanTitle = clean(title);
  const publisher = stripTrailingDots(clean(profile.publisher));
  const pages = stripPagePrefix(clean(profile.pageRangeOrCitation));
  const doi = clean(profile.doiOrIsbn);
  const url = clean(profile.sourceUrlOrRef);
  const accessDate = clean(profile.accessDate);

  const parts: string[] = [];
  if (author) parts.push(author);
  if (year) parts.push(`(${year})`);
  if (cleanTitle) parts.push(`"${cleanTitle}"`);
  if (publisher) parts.push(publisher);
  if (pages) parts.push(`${labels.pages} ${pages}`);
  if (doi) parts.push(DOI_PATTERN.test(doi) ? `DOI: ${doi}` : `${labels.isbnOrRef}: ${doi}`);
  if (url) parts.push(`URL: ${url}`);
  if (accessDate) parts.push(`[${labels.accessed} ${accessDate}]`);

  return parts.length > 0 ? `${parts.join(". ")}.` : "";
}
