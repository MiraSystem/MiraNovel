mod atlas;
mod backup;
mod beta;
mod codex;
mod compile;
mod dialogs;
mod dictionary;
mod dictionary_distribution;
mod dictionary_hunspell;
mod dictionary_manager;
mod document;
mod fonts;
mod history;
mod project;
mod search;
mod snapshot;
mod stats;
mod validation;

pub(crate) use crate::core::lektorat::commands::{
    lektorat_analyze, lektorat_cancel, lektorat_check_feature, lektorat_dict_add,
    lektorat_dict_list, lektorat_dict_remove, lektorat_engine_install, lektorat_engine_remove,
    lektorat_engine_status, lektorat_get_status, lektorat_ignore_add, lektorat_ignore_list,
    lektorat_ignore_remove, lektorat_packs_list, lektorat_settings_get, lektorat_settings_set,
};
pub(crate) use atlas::*;
pub(crate) use backup::*;
pub(crate) use beta::*;
pub(crate) use codex::*;
pub(crate) use compile::*;
pub(crate) use dialogs::*;
pub(crate) use dictionary::*;
pub(crate) use dictionary_distribution::*;
pub(crate) use dictionary_hunspell::*;
pub(crate) use dictionary_manager::*;
pub(crate) use document::*;
pub(crate) use fonts::*;
pub(crate) use history::*;
pub(crate) use project::*;
pub(crate) use search::*;
pub(crate) use snapshot::*;
pub(crate) use stats::*;
pub(crate) use validation::*;
