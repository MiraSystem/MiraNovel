use super::encoding::decode_cp1252_byte;

#[derive(Debug, Clone)]
struct GroupState {
    ignored: bool,
    bold: bool,
    italic: bool,
    uc: usize,
}

impl Default for GroupState {
    fn default() -> Self {
        Self {
            ignored: false,
            bold: false,
            italic: false,
            uc: 1,
        }
    }
}

pub struct RtfConverter;

impl RtfConverter {
    pub fn to_markdown(rtf_content: &str) -> String {
        Self::bytes_to_markdown(rtf_content.as_bytes())
    }

    pub fn bytes_to_markdown(bytes: &[u8]) -> String {
        let mut out = String::with_capacity(bytes.len() / 2);
        let mut stack: Vec<GroupState> = vec![GroupState::default()];
        let mut i = 0;
        let len = bytes.len();
        let mut current_bold = false;
        let mut current_italic = false;

        while i < len {
            let b = bytes[i];

            if b == b'{' {
                let current = stack.last().cloned().unwrap_or_default();
                stack.push(current);
                i += 1;
                continue;
            }

            if b == b'}' {
                if stack.len() > 1 {
                    stack.pop();
                }
                let top = stack.last().unwrap_or(&stack[0]);
                if current_bold && !top.bold {
                    out.push_str("**");
                    current_bold = false;
                }
                if current_italic && !top.italic {
                    out.push('*');
                    current_italic = false;
                }
                i += 1;
                continue;
            }

            let top = stack.last_mut().unwrap();

            if top.ignored {
                i += 1;
                continue;
            }

            if b == b'\\' {
                i += 1;
                if i >= len {
                    break;
                }
                let next = bytes[i];

                match next {
                    b'{' | b'}' | b'\\' => {
                        out.push(next as char);
                        i += 1;
                    }
                    b'~' => {
                        out.push('\u{00A0}');
                        i += 1;
                    }
                    b'\'' => {
                        i += 1;
                        if i + 1 < len {
                            let h1 = bytes[i] as char;
                            let h2 = bytes[i + 1] as char;
                            if let Ok(byte_val) = u8::from_str_radix(&format!("{}{}", h1, h2), 16) {
                                out.push(decode_cp1252_byte(byte_val));
                            }
                            i += 2;
                        }
                    }
                    b'*' => {
                        top.ignored = true;
                        i += 1;
                    }
                    _ if next.is_ascii_alphabetic() => {
                        let (word, param) = Self::parse_control_word(bytes, &mut i);
                        Self::apply_control_word(
                            &word,
                            param,
                            top,
                            &mut current_bold,
                            &mut current_italic,
                            &mut out,
                            bytes,
                            &mut i,
                        );
                    }
                    _ => {
                        i += 1;
                    }
                }
                continue;
            }

            if b != b'\r' && b != b'\n' {
                out.push(decode_cp1252_byte(b));
            }
            i += 1;
        }

        if current_bold {
            out.push_str("**");
        }
        if current_italic {
            out.push('*');
        }

        Self::clean_markdown(&out)
    }

    fn parse_control_word(bytes: &[u8], i: &mut usize) -> (String, Option<i32>) {
        let mut word = String::new();
        while *i < bytes.len() && bytes[*i].is_ascii_alphabetic() {
            word.push(bytes[*i] as char);
            *i += 1;
        }

        let mut param_str = String::new();
        if *i < bytes.len() && (bytes[*i] == b'-' || bytes[*i].is_ascii_digit()) {
            param_str.push(bytes[*i] as char);
            *i += 1;
            while *i < bytes.len() && bytes[*i].is_ascii_digit() {
                param_str.push(bytes[*i] as char);
                *i += 1;
            }
        }

        if *i < bytes.len() && bytes[*i] == b' ' {
            *i += 1;
        }

        let param = if !param_str.is_empty() {
            param_str.parse::<i32>().ok()
        } else {
            None
        };

        (word, param)
    }

    #[allow(clippy::too_many_arguments)]
    fn apply_control_word(
        word: &str,
        param: Option<i32>,
        top: &mut GroupState,
        current_bold: &mut bool,
        current_italic: &mut bool,
        out: &mut String,
        bytes: &[u8],
        i: &mut usize,
    ) {
        match word {
            "fonttbl" | "colortbl" | "stylesheet" | "info" | "pict" | "header" | "footer" => {
                top.ignored = true;
            }
            "par" | "line" => {
                if *current_bold {
                    out.push_str("**");
                    *current_bold = false;
                }
                if *current_italic {
                    out.push('*');
                    *current_italic = false;
                }
                out.push('\n');
            }
            "tab" => out.push('\t'),
            "b" => {
                let want = param.unwrap_or(1) != 0;
                if want != *current_bold {
                    out.push_str("**");
                    *current_bold = want;
                }
                top.bold = want;
            }
            "i" => {
                let want = param.unwrap_or(1) != 0;
                if want != *current_italic {
                    out.push('*');
                    *current_italic = want;
                }
                top.italic = want;
            }
            "uc" => {
                top.uc = param.unwrap_or(1).max(0) as usize;
            }
            "u" => {
                if let Some(code) = param {
                    let u_code = if code < 0 {
                        (code + 65536) as u32
                    } else {
                        code as u32
                    };
                    if let Some(ch) = char::from_u32(u_code) {
                        out.push(ch);
                    }
                    let skip = top.uc;
                    for _ in 0..skip {
                        if *i < bytes.len() {
                            *i += 1;
                        }
                    }
                }
            }
            _ => {}
        }
    }

    fn clean_markdown(text: &str) -> String {
        let lines: Vec<&str> = text.lines().map(|l| l.trim_end()).collect();
        lines.join("\n").trim().to_string()
    }
}
