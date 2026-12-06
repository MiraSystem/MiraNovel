import React, { useEffect, useMemo, useRef, useState } from 'react';
import { findHelpTopics, getHelpData } from './helpData';
import './help.css';

export type HelpDialogProps = {
  open: boolean;
  language: string;
  onClose: () => void;
  topicId?: string | null;
};

export function HelpDialog({ open, language, onClose, topicId }: HelpDialogProps) {
  const data = useMemo(() => getHelpData(language), [language]);
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const shown = useMemo(() => findHelpTopics(data, query), [data, query]);
  const active = data.topics.find(topic => topic.id === activeId);

  useEffect(() => {
    if (!open) return;
    setActiveId(topicId && data.topics.some(t => t.id === topicId) ? topicId : null);
    setQuery('');
  }, [open, topicId, data]);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement as HTMLElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => (topicId ? closeRef : searchRef).current?.focus(), 0);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = oldOverflow;
      previousFocus.current?.focus();
    };
  }, [open, topicId]);

  function onDialogKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const nodes = [...dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'
    )];
    if (!nodes.length) return;
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  if (!open) return null;
  return (
    <div className="mn-help-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mn-help-dialog" ref={dialogRef} role="dialog" aria-modal="true"
        aria-label={data.ui.title} onKeyDown={onDialogKeyDown}>
        <header className="mn-help-header">
          <h2>{data.ui.title}</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={data.ui.close}>×</button>
        </header>
        <div className="mn-help-body">
          <aside className="mn-help-index" aria-label={data.ui.title}>
            <input ref={searchRef} value={query} onChange={e => { setQuery(e.target.value); setActiveId(null); }}
              placeholder={data.ui.search} aria-label={data.ui.search} />
            {!shown.length && <p role="status">{data.ui.empty}</p>}
            {Object.entries(data.categories).map(([key, caption]) => {
              const topics = shown.filter(t => t.category === key);
              if (!topics.length) return null;
              return <section key={key}>
                <h3>{caption}</h3>
                {topics.map(topic => <button key={topic.id} type="button"
                  aria-current={activeId === topic.id ? 'page' : undefined}
                  onClick={() => setActiveId(topic.id)}>{topic.title}</button>)}
              </section>;
            })}
          </aside>
          <main className="mn-help-article" aria-live="polite">
            {active ? <article>
              <h3>{active.title}</h3>
              <p className="mn-help-status">{data.ui.availability}: {data.ui[active.status]}</p>
              <p>{active.summary}</p>
              <h4>{data.ui.steps}</h4>
              <ol>{active.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
            </article> : <div className="mn-help-intro">
              <h3>{data.ui.title}</h3>
              <p>{data.ui.search}</p>
            </div>}
          </main>
        </div>
      </div>
    </div>
  );
}
