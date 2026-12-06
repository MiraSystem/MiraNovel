**Gemini – MiraNovel: Zentrale Datenverwaltung korrigieren**

**Problem:** Figuren und Schauplätze, die im Binder unter „Figuren & Charaktere“ und „Weltenbau & Schauplätze“ angelegt wurden, erscheinen nicht korrekt in der Szenen-Intelligenz.

**Anweisung:**

1. Prüfe die Datenverbindungen zwischen Binder, Codex, Inspector und Szenen-Intelligenz.
2. **Alle Daten MÜSSEN zentral verwaltet werden!** Verwende eine gemeinsame Datenquelle (Single Source of Truth), keine unabhängigen oder doppelten Datenspeicher.
3. Alle im Binder angelegten Figuren und Schauplätze müssen automatisch in den entsprechenden Auswahlfeldern der Szenen-Intelligenz verfügbar sein.
4. Figuren, POV und Schauplätze müssen über eindeutige IDs mit Szenen verknüpft werden.
5. Änderungen, Neuanlagen und Löschungen müssen sofort in allen verbundenen Ansichten sichtbar sein.
6. Bestehende Projektdaten und Verknüpfungen müssen erhalten bleiben.

**Wichtig:** Analysiere zuerst die vorhandenen Stores, Datenmodelle und Speicherfunktionen. Integriere die Lösung in die bestehende Architektur, statt ein zweites Datensystem aufzubauen.

**Ziel:** Binder, Codex, Inspector, Timeline, outliner,editor, corboard, verbuund,  und Szenen-Intelligenz greifen auf dieselben zentralen Projektdaten zu und bleiben jederzeit synchron.