import de from './content/de.json';
import en from './content/en.json';
import tr from './content/tr.json';
import fr from './content/fr.json';
import es from './content/es.json';
import it from './content/it.json';
import ptBR from './content/pt-BR.json';
import nl from './content/nl.json';
import pl from './content/pl.json';

export type HelpLocale = 'de' | 'en' | 'tr' | 'fr' | 'es' | 'it' | 'pt-BR' | 'nl' | 'pl';
export type HelpStatus = 'ready' | 'partial' | 'planned';
export type HelpTopic = {
  id: string;
  category: string;
  status: HelpStatus;
  title: string;
  summary: string;
  steps: string[];
};
export type HelpData = {
  language: string;
  ui: Record<string, string>;
  categories: Record<string, string>;
  topics: HelpTopic[];
};
const collections = { de, en, tr, fr, es, it, 'pt-BR': ptBR, nl, pl };
export function resolveHelpLocale(value?: string): HelpLocale {
  const candidate = (value || 'de').replace('_', '-');
  if (candidate in collections) return candidate as HelpLocale;
  const base = candidate.split('-')[0];
  return base in collections ? (base as HelpLocale) : 'de';
}
export function getHelpData(locale?: string): HelpData {
  return collections[resolveHelpLocale(locale)] as HelpData;
}
export function findHelpTopics(data: HelpData, query: string): HelpTopic[] {
  const normalized = query.trim().toLocaleLowerCase(data.language);
  if (!normalized) return data.topics;
  return data.topics.filter(t => [t.title, t.summary, ...t.steps,
    data.categories[t.category] || ''].join(' ').toLocaleLowerCase(data.language).includes(normalized));
}
