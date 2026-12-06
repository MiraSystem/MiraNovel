#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TokenSpan<'a> {
    pub word: &'a str,
    pub utf16_start: usize,
    pub utf16_end: usize,
    pub byte_start: usize,
    pub byte_end: usize,
}

pub struct Tokenizer;

impl Tokenizer {
    pub fn tokenize(text: &str) -> Vec<TokenSpan<'_>> {
        let mut tokens = Vec::new();
        let mut chars: Vec<(usize, usize, char)> = Vec::new();
        let mut utf16_idx = 0;

        for (byte_idx, ch) in text.char_indices() {
            chars.push((byte_idx, utf16_idx, ch));
            utf16_idx += ch.len_utf16();
        }
        let total_utf16 = utf16_idx;

        let len = chars.len();
        let mut i = 0;
        while i < len {
            let (_, _, ch) = chars[i];
            if ch.is_alphabetic() {
                let start_byte = chars[i].0;
                let start_utf16 = chars[i].1;

                while i < len {
                    let curr_char = chars[i].2;
                    let is_alpha = curr_char.is_alphabetic();
                    let is_apostrophe_or_dash =
                        (curr_char == '\'' || curr_char == '’' || curr_char == '-')
                            && i + 1 < len
                            && chars[i + 1].2.is_alphabetic();

                    if is_alpha || is_apostrophe_or_dash {
                        i += 1;
                    } else {
                        break;
                    }
                }

                let end_byte = if i < len { chars[i].0 } else { text.len() };
                let end_utf16 = if i < len { chars[i].1 } else { total_utf16 };
                let word = &text[start_byte..end_byte];

                tokens.push(TokenSpan {
                    word,
                    utf16_start: start_utf16,
                    utf16_end: end_utf16,
                    byte_start: start_byte,
                    byte_end: end_byte,
                });
            } else {
                i += 1;
            }
        }

        tokens
    }
}
