use super::cancellation::Cancellation;
use super::dict::DictManager;
use super::error::LektoratError;
use super::grammar::GrammarEngine;
use super::ignore::IgnoreManager;
use super::models::{
    AnalyzeBlock, AnalyzeRequest, AnalyzeResponse, EngineState, EngineStates, IssueCategory,
    IssueSource, LektoratIssue, Severity,
};
use super::zspell_provider::ZspellProvider;
use crate::core::io::CodexIo;
use crate::core::lektorat::engine::LektoratEngine;
use std::collections::HashSet;
use std::path::Path;

pub struct LektoratService;

impl LektoratService {
    pub fn analyze(req: &AnalyzeRequest) -> Result<AnalyzeResponse, LektoratError> {
        // Wenn der Auftrag gekündigt wurde: keine Analyse starten.
        if Cancellation::is_cancelled(&req.request_id) {
            let _ = Cancellation::take(&req.request_id);
            return Err(LektoratError::request_cancelled(&req.request_id));
        }

        let mut issues: Vec<LektoratIssue> = Vec::new();
        let mut engine_states = EngineStates::default();

        if req.checks.spelling {
            match ZspellProvider::get_or_load_dictionary(&req.language) {
                Ok(dict) => {
                    engine_states.spell = EngineState::Ok;
                    let (custom_words, codex_names, ignored_fingerprints) =
                        Self::collect_context_words(&req.language, &req.document_id);

                    for block in &req.blocks {
                        let spell_issues = Self::analyze_spell_block(
                            block,
                            &req.language,
                            &dict,
                            &custom_words,
                            &codex_names,
                            &ignored_fingerprints,
                        );
                        issues.extend(spell_issues);
                    }
                }
                Err(_) => {
                    engine_states.spell = EngineState::Unavailable;
                }
            }
        }

        if req.checks.grammar {
            for block in &req.blocks {
                issues.extend(GrammarEngine::analyze_block(
                    &block.block_id,
                    block.version,
                    &block.text,
                ));
            }
            engine_states.grammar = EngineState::Ok;
        } else {
            engine_states.grammar = EngineState::Disabled;
        }

        if req.checks.style {
            for block in &req.blocks {
                issues.extend(LektoratEngine::analyze_block(
                    &block.block_id,
                    block.version,
                    &block.text,
                ));
            }
            engine_states.style = EngineState::Ok;
        } else {
            engine_states.style = EngineState::Disabled;
        }

        // Zwischencheck: Während der Prüfung gekündigt?
        if Cancellation::is_cancelled(&req.request_id) {
            let _ = Cancellation::take(&req.request_id);
            return Err(LektoratError::request_cancelled(&req.request_id));
        }

        Ok(AnalyzeResponse {
            request_id: req.request_id.clone(),
            issues,
            engines: engine_states,
        })
    }

    fn collect_context_words(
        lang: &str,
        doc_or_proj_path: &str,
    ) -> (HashSet<String>, HashSet<String>, HashSet<String>) {
        let mut custom = HashSet::new();
        let mut codex = HashSet::new();
        let mut ignored = HashSet::new();

        if let Ok(user_dict_p) = DictManager::user_dict_path(lang) {
            for w in DictManager::read_words(&user_dict_p) {
                custom.insert(w.to_lowercase());
                custom.insert(w);
            }
        }

        let p = Path::new(doc_or_proj_path);
        let project_dir = if p.join("codex").exists() || p.join("binder.json").exists() {
            Some(p)
        } else {
            p.parent().filter(|parent| {
                parent.join("codex").exists() || parent.join("binder.json").exists()
            })
        };

        if let Some(dir) = project_dir {
            let proj_dict = DictManager::project_dict_path(dir);
            for w in DictManager::read_words(&proj_dict) {
                custom.insert(w.to_lowercase());
                custom.insert(w);
            }

            let ignored_list = IgnoreManager::load_ignored(dir);
            ignored.extend(ignored_list.fingerprints);

            if let Ok(entries) = CodexIo::list_entries(dir) {
                for entry in entries {
                    let name = entry.frontmatter.name.trim();
                    if !name.is_empty() {
                        codex.insert(name.to_string());
                        codex.insert(name.to_lowercase());
                    }
                    for alias in entry.frontmatter.aliases {
                        let a = alias.trim();
                        if !a.is_empty() {
                            codex.insert(a.to_string());
                            codex.insert(a.to_lowercase());
                        }
                    }
                }
            }
        }

        (custom, codex, ignored)
    }

    fn analyze_spell_block(
        block: &AnalyzeBlock,
        lang: &str,
        dict: &zspell::Dictionary,
        custom: &HashSet<String>,
        codex: &HashSet<String>,
        ignored_fp: &HashSet<String>,
    ) -> Vec<LektoratIssue> {
        let errors = ZspellProvider::check_text(dict, lang, &block.text, custom, codex);
        let mut issues = Vec::new();

        for err in errors {
            let fp = format!("spell:{}:{}", lang, err.word);
            if ignored_fp.contains(&fp) {
                continue;
            }

            issues.push(LektoratIssue {
                id: format!("spell_{}_{}", block.block_id, err.utf16_start),
                fingerprint: fp,
                category: IssueCategory::Spelling,
                severity: Severity::Error,
                source: IssueSource::Spell,
                rule_id: Some("SPELL_UNKNOWN_WORD".to_string()),
                message: format!("Möglicher Rechtschreibfehler: „{}“", err.word),
                block_id: block.block_id.clone(),
                block_version: block.version,
                start: err.utf16_start,
                end: err.utf16_end,
                suggestions: Vec::new(),
            });
        }

        issues
    }
}
