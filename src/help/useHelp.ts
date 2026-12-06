import { useEffect, useState } from 'react';

export function useHelp() {
  const [open, setOpen] = useState(false);
  const [topicId, setTopicId] = useState<string | null>(null);
  function showHelp(topic?: string) { setTopicId(topic ?? null); setOpen(true); }
  function closeHelp() { setOpen(false); }
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key !== 'F1' || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const target = event.target as HTMLElement | null;
      const context = target?.closest<HTMLElement>('[data-help-topic]')?.dataset.helpTopic;
      showHelp(context || undefined);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);
  return { open, topicId, showHelp, closeHelp };
}
