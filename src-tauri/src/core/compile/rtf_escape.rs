/// Escaped ein Zeichen für RTF.
/// Sonderzeichen wie \ { } werden mit Backslash maskiert.
/// Nicht-ASCII-Zeichen werden als Unicode-Escape `\uN?` ausgegeben.
pub fn escape_rtf(ch: char) -> String {
    match ch {
        '\\' => "\\\\".to_string(),
        '{' => "\\{".to_string(),
        '}' => "\\}".to_string(),
        '\n' => "\\par ".to_string(),
        '\r' => String::new(),
        '\t' => "\\tab ".to_string(),
        c if c.is_ascii() => c.to_string(),
        // Nicht-ASCII: \u<codepoint>?
        c => format!("\\u{}?", c as u32),
    }
}

/// Escaped einen vollständigen String für RTF.
pub fn escape_str(text: &str) -> String {
    let mut out = String::with_capacity(text.len() * 2);
    for ch in text.chars() {
        out.push_str(&escape_rtf(ch));
    }
    out
}

/// Konvertiert einen reinen Text-String in ein minimales RTF-Dokument.
pub fn text_to_rtf(text: &str) -> String {
    let body = escape_str(text);
    format!(
        r#"{{\rtf1\ansi\deff0
{{\fonttbl{{\f0\fswiss\fcharset0 Arial;}}}}
{{\colortbl;\red0\green0\blue0;}}
\pard\plain\f0\fs24
{body}
}}"#
    )
}
