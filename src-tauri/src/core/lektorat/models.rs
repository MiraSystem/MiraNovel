use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzeBlock {
    pub block_id: String,
    pub version: u64,
    pub text: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzeChecks {
    pub spelling: bool,
    pub grammar: bool,
    pub style: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzeRequest {
    pub request_id: String,
    pub document_id: String,
    pub blocks: Vec<AnalyzeBlock>,
    pub language: String,
    pub checks: AnalyzeChecks,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub project_dir: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum IssueCategory {
    Spelling,
    Grammar,
    Punctuation,
    Style,
    Repetition,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Severity {
    Error,
    Warning,
    Hint,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum IssueSource {
    Spell,
    RuleEngine,
    Languagetool,
    Style,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LektoratSuggestion {
    pub replacement: String,
    pub explanation: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LektoratIssue {
    pub id: String,
    pub fingerprint: String,
    pub category: IssueCategory,
    pub severity: Severity,
    pub source: IssueSource,
    pub rule_id: Option<String>,
    pub message: String,
    pub block_id: String,
    pub block_version: u64,
    pub start: usize,
    pub end: usize,
    pub suggestions: Vec<LektoratSuggestion>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum EngineState {
    Ok,
    Disabled,
    NotInstalled,
    Starting,
    Unavailable,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineStates {
    pub spell: EngineState,
    pub grammar: EngineState,
    pub style: EngineState,
}

impl Default for EngineStates {
    fn default() -> Self {
        Self {
            spell: EngineState::Ok,
            grammar: EngineState::NotInstalled,
            style: EngineState::Ok,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzeResponse {
    pub request_id: String,
    pub issues: Vec<LektoratIssue>,
    pub engines: EngineStates,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LektoratStatus {
    pub features: Vec<String>,
    pub lektorat_pro_enabled: bool,
    pub engines: EngineStates,
}
