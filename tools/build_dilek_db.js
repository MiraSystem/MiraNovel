import { readFileSync, mkdirSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { resolve, dirname } from "node:path";

function trNorm(str) {
  if (!str) return "";
  return str
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLocaleLowerCase("tr-TR")
    .trim();
}

const inputPath = resolve("tools/dilek.json");
const outputPath = resolve("src-tauri/resources/dictionaries/dilek_tr.db");

console.log(`[build_dilek_db] Reading source: ${inputPath}...`);
const rawData = readFileSync(inputPath, "utf8");
const items = JSON.parse(rawData);
console.log(`[build_dilek_db] Loaded ${items.length} records.`);

mkdirSync(dirname(outputPath), { recursive: true });

// Create fresh database
if (existsSync(outputPath)) {
  const fs = await import("node:fs");
  fs.unlinkSync(outputPath);
}

const db = new DatabaseSync(outputPath);

db.exec(`
  PRAGMA journal_mode = OFF;
  PRAGMA synchronous = OFF;
  PRAGMA page_size = 4096;

  CREATE TABLE entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    madde_id TEXT,
    word TEXT NOT NULL,
    word_normalized TEXT NOT NULL,
    phonetic TEXT,
    etymology TEXT,
    meanings_json TEXT NOT NULL,
    idioms_json TEXT NOT NULL,
    compounds TEXT
  );

  CREATE INDEX idx_entries_normalized ON entries(word_normalized);
  CREATE INDEX idx_entries_word ON entries(word);
`);

const insertStmt = db.prepare(`
  INSERT INTO entries (
    madde_id, word, word_normalized, phonetic, etymology, meanings_json, idioms_json, compounds
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

db.exec("BEGIN TRANSACTION;");

let count = 0;
for (const item of items) {
  const word = item.madde?.trim();
  if (!word) continue;

  const normalized = trNorm(word);
  const phonetic = item.telaffuz?.trim() || null;
  const etymology = item.lisan?.trim() || null;
  const compounds = item.birlesikler?.trim() || null;

  // Process meanings
  const meanings = [];
  if (Array.isArray(item.anlamlarListe)) {
    for (const sense of item.anlamlarListe) {
      if (!sense || !sense.anlam) continue;

      let partOfSpeech = null;
      let fieldOfUsage = null;

      if (Array.isArray(sense.ozelliklerListe)) {
        for (const oz of sense.ozelliklerListe) {
          if (!oz) continue;
          if (oz.tur === "3" || !partOfSpeech) {
            partOfSpeech = oz.tam_adi || oz.kisa_adi || null;
          } else if (oz.tur === "1") {
            fieldOfUsage = oz.tam_adi || null;
          }
        }
      }

      const examples = [];
      if (Array.isArray(sense.orneklerListe)) {
        for (const ex of sense.orneklerListe) {
          if (!ex || !ex.ornek) continue;
          let text = ex.ornek.trim();
          if (Array.isArray(ex.yazar) && ex.yazar.length > 0) {
            const author = ex.yazar.map((y) => y.tam_adi || y.kisa_adi).filter(Boolean).join(", ");
            if (author) text += ` — ${author}`;
          }
          examples.push(text);
        }
      }

      meanings.push({
        part_of_speech: partOfSpeech,
        definition: sense.anlam.trim(),
        examples,
        field_of_usage: fieldOfUsage,
      });
    }
  }

  // Process idioms (atasozu)
  const idioms = [];
  if (Array.isArray(item.atasozu)) {
    for (const a of item.atasozu) {
      if (a && a.madde) {
        idioms.push(a.madde.trim());
      }
    }
  }

  insertStmt.run(
    item.madde_id ? String(item.madde_id) : null,
    word,
    normalized,
    phonetic,
    etymology,
    JSON.stringify(meanings),
    JSON.stringify(idioms),
    compounds
  );
  count++;
}

db.exec("COMMIT;");
console.log(`[build_dilek_db] Successfully inserted ${count} entries into ${outputPath}`);

// Test query
const testQuery = db.prepare("SELECT * FROM entries WHERE word_normalized = ?");
const rows = testQuery.all("kitap");
console.log(`[build_dilek_db] Test lookup 'kitap': found ${rows.length} entry/entries.`);
if (rows.length > 0) {
  console.log("Sample lemma:", rows[0].word, "| Etymology:", rows[0].etymology);
}

db.close();
