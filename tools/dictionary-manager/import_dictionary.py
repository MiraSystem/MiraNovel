#!/usr/bin/env python3
"""Build MiraNovel synonym SQLite databases from licensed data sources. stdlib only."""
import argparse
import csv
import json
import re
import sqlite3
from pathlib import Path

SCHEMA = '''
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS synsets (
  id INTEGER PRIMARY KEY,
  source_synset_id TEXT,
  description TEXT
);
CREATE TABLE IF NOT EXISTS terms (
  id INTEGER PRIMARY KEY,
  synset_id INTEGER NOT NULL REFERENCES synsets(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  word_key TEXT NOT NULL,
  register TEXT,
  UNIQUE(synset_id, word)
);
CREATE INDEX IF NOT EXISTS idx_terms_word_key ON terms(word_key);
CREATE INDEX IF NOT EXISTS idx_terms_synset ON terms(synset_id);
'''

def norm(word, lang):
    # Python casefold is not Turkish-locale-aware. Handle dotted/dotless I explicitly.
    if lang.lower().startswith('tr'):
        word = word.replace('I', 'ı').replace('İ', 'i')
    return word.casefold().strip()

def init_db(output, language, source, license_name, source_url):
    path = Path(output)
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        path.unlink()
    con = sqlite3.connect(path)
    con.executescript(SCHEMA)
    con.executemany('INSERT INTO metadata(key,value) VALUES (?,?)', [
        ('schema_version', '1'), ('language', language), ('source', source),
        ('license', license_name), ('source_url', source_url),
    ])
    return con

def sql_fields(line):
    # Only called on one-row INSERT tuples from the OpenThesaurus dump.
    s = line.strip().rstrip(',;')
    if not (s.startswith('(') and s.endswith(')')):
        raise ValueError('unexpected SQL tuple: ' + s[:80])
    values, buf, quote, i = [], [], False, 1
    while i < len(s)-1:
        c = s[i]
        if quote:
            if c == '\\' and i+1 < len(s)-1:
                nxt = s[i+1]
                buf.append({'n':'\n', 'r':'\r', 't':'\t', '0':'\x00', 'Z':'\x1a'}.get(nxt, nxt))
                i += 2
                continue
            if c == "'":
                if i+1 < len(s)-1 and s[i+1] == "'":
                    buf.append("'"); i += 2; continue
                quote = False
            else:
                buf.append(c)
        else:
            if c == "'": quote = True
            elif c == ',':
                val=''.join(buf).strip()
                values.append(None if val == 'NULL' else val)
                buf=[]
            else: buf.append(c)
        i+=1
    val=''.join(buf).strip()
    values.append(None if val == 'NULL' else val)
    return values

def import_openthesaurus(con, source, lang):
    visible = set()
    levels = {}
    table = None
    with open(source, encoding='utf-8') as f:
        for line in f:
            if line.startswith('INSERT INTO `'):
                m = re.match(r'INSERT INTO `([^`]+)` VALUES', line)
                table = m.group(1) if m else None
                continue
            if line.startswith('UNLOCK TABLES;'):
                table = None
            if not line.startswith('(') or table not in ('synset', 'term', 'term_level'):
                continue
            r=sql_fields(line)
            if table == 'synset' and r[3] == '0x01':
                visible.add(int(r[0]))
            elif table == 'term_level':
                levels[int(r[0])] = r[2]
    con.executemany('INSERT INTO synsets(id,source_synset_id) VALUES (?,?)', ((sid,str(sid)) for sid in sorted(visible)))
    total=0
    batch=[]
    table=None
    with open(source, encoding='utf-8') as f:
        for line in f:
            if line.startswith('INSERT INTO `'):
                m=re.match(r'INSERT INTO `([^`]+)` VALUES',line)
                table=m.group(1) if m else None
                continue
            if line.startswith('UNLOCK TABLES;'): table=None
            if table != 'term' or not line.startswith('('): continue
            r=sql_fields(line)
            synset=int(r[6])
            if synset not in visible: continue
            word=r[8]
            if not word: continue
            register=levels.get(int(r[3])) if r[3] else None
            batch.append((synset,word,norm(word,lang),register))
            if len(batch)>=5000:
                con.executemany('INSERT OR IGNORE INTO terms(synset_id,word,word_key,register) VALUES (?,?,?,?)', batch)
                total+=len(batch); batch=[]
    if batch:
        con.executemany('INSERT OR IGNORE INTO terms(synset_id,word,word_key,register) VALUES (?,?,?,?)', batch)
        total+=len(batch)
    return total

def import_pairs(con, path, lang, fmt):
    if fmt == 'json':
        with open(path,encoding='utf-8') as f: rows=json.load(f)
        if not isinstance(rows,list): raise ValueError('JSON must be an array of objects')
    else:
        with open(path,encoding='utf-8-sig', newline='') as f:
            rows=list(csv.DictReader(f, delimiter='\t' if fmt=='tsv' else ','))
    groups={}
    term_rows=set()
    for i,row in enumerate(rows):
        word=(row.get('word') or '').strip()
        synonym=(row.get('synonym') or '').strip()
        if not word or not synonym: continue
        # Without a group_id, each pair represents a distinct sense.
        group=(row.get('group_id') or '').strip() or f'pair:{i}'
        if group not in groups:
            cur=con.execute('INSERT INTO synsets(source_synset_id) VALUES (?)',(group,))
            groups[group]=cur.lastrowid
        sid=groups[group]
        register=(row.get('register') or '').strip() or None
        for w in (word,synonym):
            term_rows.add((sid,w,norm(w,lang),register))
    con.executemany('INSERT OR IGNORE INTO terms(synset_id,word,word_key,register) VALUES (?,?,?,?)',sorted(term_rows))
    return len(term_rows)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--format',choices=('openthesaurus','csv','tsv','json'),required=True)
    ap.add_argument('--input',required=True)
    ap.add_argument('--output',required=True)
    ap.add_argument('--language',required=True,help='e.g. de-DE, tr-TR, en-US')
    ap.add_argument('--source',required=True,help='Dataset name')
    ap.add_argument('--license',required=True,help='Dataset license; verify redistribution rights')
    ap.add_argument('--source-url',default='')
    args=ap.parse_args()
    con=init_db(args.output,args.language,args.source,args.license,args.source_url)
    try:
        with con:
            if args.format=='openthesaurus':
                count=import_openthesaurus(con,args.input,args.language)
            else:
                count=import_pairs(con,args.input,args.language,args.format)
            con.execute('DELETE FROM synsets WHERE id NOT IN (SELECT DISTINCT synset_id FROM terms)')
        synsets=con.execute('SELECT COUNT(*) FROM synsets').fetchone()[0]
        terms=con.execute('SELECT COUNT(*) FROM terms').fetchone()[0]
        print(f'Created {args.output} | {args.language} | {synsets} synsets | {terms} terms | processed {count}')
    finally: con.close()

if __name__=='__main__': main()
