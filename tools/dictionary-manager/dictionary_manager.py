#!/usr/bin/env python3
"""MiraNovel Dictionary Manager: Tk GUI for licensed synonym imports."""
import csv
import io
import json
import sqlite3
import tempfile
import threading
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
import tkinter as tk
from tkinter import ttk, filedialog, messagebox
from import_dictionary import SCHEMA, norm

MAX_BYTES = 8 * 1024 * 1024
LANGS = {'Deutsch': 'de-DE', 'Türkçe': 'tr-TR', 'English': 'en-US'}

class TableParser(HTMLParser):
    def __init__(self):
        super().__init__(); self.rows=[]; self.row=None; self.cell=None; self.in_table=0
    def handle_starttag(self, tag, attrs):
        if tag=='table': self.in_table+=1
        if not self.in_table: return
        if tag=='tr': self.row=[]
        if tag in ('td','th') and self.row is not None: self.cell=[]
    def handle_data(self, data):
        if self.cell is not None: self.cell.append(data)
    def handle_endtag(self,tag):
        if tag in ('td','th') and self.cell is not None and self.row is not None:
            self.row.append(''.join(self.cell).strip()); self.cell=None
        if tag=='tr' and self.row is not None:
            if len(self.row)>=2: self.rows.append(self.row)
            self.row=None
        if tag=='table' and self.in_table: self.in_table-=1

def parse_records(content, fmt):
    """Return records as (word, synonym, group_id, register); no automatic website crawling."""
    records=[]
    if fmt=='JSON':
        data=json.loads(content)
        if isinstance(data,dict): data=data.get('entries',data.get('words',None))
        if not isinstance(data,list): raise ValueError('JSON: Liste oder Objekt mit entries/words erwartet.')
        for i,row in enumerate(data):
            if not isinstance(row,dict): continue
            word=str(row.get('word','')).strip()
            syns=row.get('synonyms',row.get('synonym',[]))
            if isinstance(syns,str): syns=[s.strip() for s in syns.split(',')]
            if not isinstance(syns,list): continue
            group=str(row.get('group_id') or f'pair:{i}')
            for syn in syns:
                if word and str(syn).strip(): records.append((word,str(syn).strip(),group,str(row.get('register',''))))
    elif fmt in ('CSV','TSV'):
        reader=csv.DictReader(io.StringIO(content), delimiter='\t' if fmt=='TSV' else ',')
        if not reader.fieldnames or not {'word','synonym'}.issubset(set(reader.fieldnames)):
            raise ValueError('CSV/TSV benötigt die Spalten word und synonym.')
        for i,row in enumerate(reader):
            word=(row.get('word') or '').strip()
            syn=(row.get('synonym') or '').strip()
            if word and syn: records.append((word,syn,(row.get('group_id') or f'pair:{i}').strip(),(row.get('register') or '').strip()))
    elif fmt=='TXT':
        for i,line in enumerate(content.splitlines()):
            if not line.strip() or line.lstrip().startswith('#'): continue
            parts=line.split(';',1)
            if len(parts)<2: continue
            word=parts[0].strip()
            for syn in parts[1].split(','):
                if word and syn.strip(): records.append((word,syn.strip(),f'line:{i}',''))
    elif fmt=='HTML-Tabelle':
        parser=TableParser(); parser.feed(content)
        rows=parser.rows
        if rows and rows[0][0].lower() in ('wort','word','kelime'):
            rows=rows[1:]
        for i,row in enumerate(rows):
            word=row[0].strip()
            for syn in row[1].split(','):
                if word and syn.strip(): records.append((word,syn.strip(),f'row:{i}',''))
    else: raise ValueError('Nicht unterstütztes Format.')
    if not records: raise ValueError('Keine Synonympaare gefunden. Quellformat/Spalten überprüfen.')
    return records

def write_db(path, lang, records, source, license_name, source_url, overwrite=False):
    path=Path(path); path.parent.mkdir(parents=True,exist_ok=True)
    if path.exists() and not overwrite: raise FileExistsError('Zieldatei existiert. Zum Schutz der Daten abgebrochen.')
    # Atomic replacement avoids leaving a corrupt db after import failures.
    with tempfile.TemporaryDirectory(dir=path.parent) as temp:
        tmp=Path(temp)/'dictionary.db'
        con=sqlite3.connect(tmp)
        try:
            con.executescript(SCHEMA)
            meta=[('schema_version','1'),('language',lang),('source',source),('license',license_name),('source_url',source_url)]
            con.executemany('INSERT INTO metadata(key,value) VALUES (?,?)',meta)
            groups={}
            with con:
                for word,syn,grp,register in records:
                    if grp not in groups:
                        groups[grp]=con.execute('INSERT INTO synsets(source_synset_id) VALUES (?)',(grp,)).lastrowid
                    sid=groups[grp]
                    for term in (word,syn):
                        con.execute('INSERT OR IGNORE INTO terms(synset_id,word,word_key,register) VALUES (?,?,?,?)',
                                    (sid,term,norm(term,lang),register or None))
            count=con.execute('SELECT COUNT(*) FROM terms').fetchone()[0]
            group_count=con.execute('SELECT COUNT(*) FROM synsets').fetchone()[0]
        finally: con.close()
        tmp.replace(path)
    return group_count,count

class App:
    def __init__(self,root):
        self.root=root; root.title('MiraNovel Dictionary Manager'); root.geometry('900x720'); root.minsize(720,600)
        self.lang=tk.StringVar(value='Türkçe'); self.fmt=tk.StringVar(value='CSV')
        self.source=tk.StringVar(value=''); self.url=tk.StringVar(value=''); self.license=tk.StringVar(value='')
        self.target=tk.StringVar(value=str(Path.home()/'dilek_tr.db'))
        self.agree=tk.BooleanVar(value=False); self.overwrite=tk.BooleanVar(value=False)
        self.records=[]; self.raw=''
        frame=ttk.Frame(root,padding=14); frame.pack(fill='both',expand=True)
        ttk.Label(frame,text='MiraNovel Dictionary Manager',font=('Segoe UI',17,'bold')).pack(anchor='w',pady=(0,8))
        ttk.Label(frame,text='Synonyme aus lizenzierten Dateien, Text oder einer einzelnen HTTPS-Datenquelle in SQLite importieren.').pack(anchor='w')
        row=ttk.Frame(frame); row.pack(fill='x',pady=10)
        ttk.Label(row,text='Sprache:').pack(side='left'); ttk.Combobox(row,textvariable=self.lang,values=list(LANGS),state='readonly',width=15).pack(side='left',padx=8)
        ttk.Label(row,text='Format:').pack(side='left',padx=(12,0)); ttk.Combobox(row,textvariable=self.fmt,values=['CSV','TSV','JSON','TXT','HTML-Tabelle'],state='readonly',width=15).pack(side='left',padx=8)
        ttk.Button(row,text='Datei öffnen…',command=self.open_file).pack(side='left',padx=10)
        self.lang.trace_add('write',self.update_default_target)
        urlrow=ttk.Frame(frame); urlrow.pack(fill='x',pady=5)
        ttk.Label(urlrow,text='HTTPS-URL:').pack(side='left'); ttk.Entry(urlrow,textvariable=self.url).pack(side='left',fill='x',expand=True,padx=8)
        ttk.Button(urlrow,text='URL laden',command=self.fetch_url).pack(side='left')
        ttk.Label(frame,text='Inhalt (oder Datei auswählen):').pack(anchor='w',pady=(8,3))
        textframe=ttk.Frame(frame); textframe.pack(fill='both',expand=True)
        self.editor=tk.Text(textframe,height=12,wrap='none',font=('Consolas',10)); self.editor.pack(fill='both',expand=True)
        self.editor.insert('1.0','word,synonym,group_id\ngüzel,hoş,1\ngüzel,alımlı,1\ncevap,yanıt,2\n')
        ttk.Button(frame,text='Vorschau aktualisieren',command=self.preview).pack(anchor='w',pady=8)
        self.table=ttk.Treeview(frame,columns=('word','synonym','group'),show='headings',height=7)
        for col,label in [('word','Wort'),('synonym','Synonym'),('group','Gruppe')]:
            self.table.heading(col,text=label); self.table.column(col,width=180)
        self.table.pack(fill='both',expand=True)
        row=ttk.Frame(frame); row.pack(fill='x',pady=8)
        ttk.Label(row,text='Lizenz / Rechte:').pack(side='left'); ttk.Entry(row,textvariable=self.license).pack(side='left',fill='x',expand=True,padx=8)
        row2=ttk.Frame(frame); row2.pack(fill='x',pady=3)
        ttk.Label(row2,text='Zieldatei:').pack(side='left'); ttk.Entry(row2,textvariable=self.target).pack(side='left',fill='x',expand=True,padx=8)
        ttk.Button(row2,text='Speichern unter…',command=self.pick_target).pack(side='left')
        ttk.Checkbutton(frame,text='Ich habe die notwendigen Rechte für diesen Import und die beabsichtigte Verwendung.',variable=self.agree).pack(anchor='w',pady=3)
        ttk.Checkbutton(frame,text='Bestehende Zieldatenbank ersetzen (vorher Sicherung erstellen!)',variable=self.overwrite).pack(anchor='w')
        ttk.Button(frame,text='SQLite-Datenbank erstellen',command=self.save).pack(anchor='w',pady=(8,4))
        self.status=tk.StringVar(value='Bereit. CSV: word,synonym,group_id | TXT: wort;synonym1,synonym2')
        ttk.Label(frame,textvariable=self.status,wraplength=850).pack(anchor='w')
    def update_default_target(self,*_):
        code=LANGS[self.lang.get()].split('-')[0]
        current=Path(self.target.get())
        self.target.set(str(current.with_name(f'dilek_{code}.db')))
    def open_file(self):
        path=filedialog.askopenfilename(filetypes=[('Wörterbücher','*.csv *.tsv *.json *.txt *.html *.htm'),('Alle Dateien','*.*')])
        if not path:return
        try:
            data=Path(path).read_text(encoding='utf-8-sig')
            ext=Path(path).suffix.lower()
            choice={'.csv':'CSV','.tsv':'TSV','.json':'JSON','.txt':'TXT','.html':'HTML-Tabelle','.htm':'HTML-Tabelle'}.get(ext)
            if choice:self.fmt.set(choice)
            self.editor.delete('1.0','end'); self.editor.insert('1.0',data); self.source.set(path)
            self.preview()
        except Exception as e:messagebox.showerror('Fehler',str(e))
    def fetch_url(self):
        url=self.url.get().strip()
        if not url.startswith('https://'): messagebox.showerror('URL','Nur HTTPS-URLs sind erlaubt.');return
        if not self.agree.get():messagebox.showwarning('Nutzungsrechte','Bitte bestätige zuerst die Nutzungsrechte.');return
        self.status.set('Lade URL…')
        def work():
            try:
                req=urllib.request.Request(url,headers={'User-Agent':'MiraNovelDictionaryManager/1.0 (user-initiated single URL fetch)'})
                with urllib.request.urlopen(req,timeout=15) as resp:
                    if resp.geturl().split(':',1)[0]!='https':raise ValueError('Weiterleitung auf nicht-HTTPS abgelehnt.')
                    raw=resp.read(MAX_BYTES+1)
                    if len(raw)>MAX_BYTES:raise ValueError('Datei größer als 8 MB.')
                    charset=resp.headers.get_content_charset() or 'utf-8'
                    content=raw.decode(charset)
                self.root.after(0,lambda: self.set_fetched(content,url))
            except Exception as e: self.root.after(0,lambda err=str(e):messagebox.showerror('Downloadfehler',err))
        threading.Thread(target=work,daemon=True).start()
    def set_fetched(self,content,url):
        self.editor.delete('1.0','end'); self.editor.insert('1.0',content); self.source.set(url)
        self.status.set('URL geladen. Format auswählen und Vorschau aktualisieren.')
        self.preview()
    def preview(self):
        try:
            self.records=parse_records(self.editor.get('1.0','end-1c'),self.fmt.get())
            for item in self.table.get_children():self.table.delete(item)
            for word,syn,group,_ in self.records[:100]:self.table.insert('','end',values=(word,syn,group))
            self.status.set(f'{len(self.records)} Synonympaare erkannt; Vorschau zeigt maximal 100. Hier werden noch keine Dateien verändert.')
        except Exception as e:
            self.records=[];self.status.set(f'Importformat prüfen: {e}')
    def pick_target(self):
        filename=filedialog.asksaveasfilename(defaultextension='.db',filetypes=[('SQLite DB','*.db')],initialfile=Path(self.target.get()).name)
        if filename:self.target.set(filename)
    def save(self):
        if not self.agree.get():messagebox.showwarning('Nutzungsrechte','Bitte Nutzungsrechte bestätigen.');return
        if not self.license.get().strip():messagebox.showwarning('Lizenz','Bitte Quelle/Lizenz angeben.');return
        self.preview()
        if not self.records:return
        dest=Path(self.target.get())
        if dest.exists() and self.overwrite.get():
            if not messagebox.askyesno('Achtung',f'Vorhandene Datei ersetzen?\n{dest}\nBitte vorher sichern!'):return
        try:
            groups,terms=write_db(dest,LANGS[self.lang.get()],self.records,self.source.get() or 'Manual import',self.license.get().strip(),self.url.get().strip(),self.overwrite.get())
            self.status.set(f'Erstellt: {dest} | {groups} Synonymgruppen, {terms} Worteinträge')
            messagebox.showinfo('Erfolg',self.status.get())
        except Exception as e:messagebox.showerror('Import fehlgeschlagen',str(e))

if __name__=='__main__':
    root=tk.Tk(); App(root); root.mainloop()
