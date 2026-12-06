use std::collections::BTreeSet;
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::process::Command;

pub struct FontScanner;

impl FontScanner {
    pub fn get_system_fonts() -> Vec<String> {
        let mut fonts = BTreeSet::new();

        #[cfg(target_os = "windows")]
        {
            Self::scan_windows_registry(&mut fonts);
            let mut dirs = vec![PathBuf::from(r"C:\Windows\Fonts")];
            if let Ok(local) = std::env::var("LOCALAPPDATA") {
                dirs.push(PathBuf::from(local).join(r"Microsoft\Windows\Fonts"));
            }
            Self::scan_font_dirs(&dirs, &mut fonts);
        }

        #[cfg(target_os = "macos")]
        {
            Self::scan_command_fonts("fc-list", &[":", "family"], &mut fonts);
            let mut dirs = vec![
                PathBuf::from("/System/Library/Fonts"),
                PathBuf::from("/Library/Fonts"),
            ];
            if let Ok(home) = std::env::var("HOME") {
                dirs.push(PathBuf::from(home).join("Library/Fonts"));
            }
            Self::scan_font_dirs(&dirs, &mut fonts);
        }

        #[cfg(target_os = "linux")]
        {
            Self::scan_command_fonts("fc-list", &[":", "family"], &mut fonts);
            let mut dirs = vec![
                PathBuf::from("/usr/share/fonts"),
                PathBuf::from("/usr/local/share/fonts"),
            ];
            if let Ok(home) = std::env::var("HOME") {
                dirs.push(PathBuf::from(home.clone()).join(".fonts"));
                dirs.push(PathBuf::from(home).join(".local/share/fonts"));
            }
            Self::scan_font_dirs(&dirs, &mut fonts);
        }

        for f in Self::default_novel_fonts() {
            fonts.insert(f.to_string());
        }

        fonts.into_iter().collect()
    }

    #[cfg(target_os = "windows")]
    fn scan_windows_registry(fonts: &mut BTreeSet<String>) {
        let keys = [
            r"HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts",
            r"HKCU\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts",
        ];
        for key in keys {
            if let Ok(output) = Command::new("reg").args(["query", key]).output()
                && let Ok(stdout) = String::from_utf8(output.stdout)
            {
                for line in stdout.lines() {
                    if let Some((raw_name, _)) = line.split_once("REG_SZ") {
                        let clean = Self::clean_font_name(raw_name.trim());
                        if !clean.is_empty() {
                            fonts.insert(clean);
                        }
                    }
                }
            }
        }
    }

    #[cfg(any(target_os = "macos", target_os = "linux"))]
    fn scan_command_fonts(cmd: &str, args: &[&str], fonts: &mut BTreeSet<String>) {
        let Ok(output) = Command::new(cmd).args(args).output() else {
            return;
        };
        let Ok(stdout) = String::from_utf8(output.stdout) else {
            return;
        };
        for line in stdout.lines() {
            for part in line.split(',') {
                let clean = Self::clean_font_name(part.trim());
                if !clean.is_empty() {
                    fonts.insert(clean);
                }
            }
        }
    }

    fn scan_font_dirs(dirs: &[PathBuf], fonts: &mut BTreeSet<String>) {
        for dir in dirs {
            if !dir.exists() {
                continue;
            }
            for entry in walkdir::WalkDir::new(dir)
                .max_depth(2)
                .into_iter()
                .filter_map(|e| e.ok())
            {
                let path = entry.path();
                let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
                    continue;
                };
                if !matches!(ext.to_ascii_lowercase().as_str(), "ttf" | "otf" | "ttc") {
                    continue;
                }
                if let Some(family) = Self::parse_font_family(path) {
                    let clean = Self::clean_font_name(&family);
                    if !clean.is_empty() {
                        fonts.insert(clean);
                    }
                }
            }
        }
    }

    fn parse_font_family(path: &Path) -> Option<String> {
        let mut file = File::open(path).ok()?;
        let mut buf = [0u8; 12];
        file.read_exact(&mut buf).ok()?;
        let tag = &buf[0..4];

        let offset = if tag == b"ttcf" {
            let mut skip = [0u8; 8];
            file.read_exact(&mut skip).ok()?;
            let mut first_off = [0u8; 4];
            file.read_exact(&mut first_off).ok()?;
            u32::from_be_bytes(first_off) as u64
        } else {
            0u64
        };

        file.seek(SeekFrom::Start(offset)).ok()?;
        let mut header = [0u8; 12];
        file.read_exact(&mut header).ok()?;
        let num_tables = u16::from_be_bytes([header[4], header[5]]) as usize;

        let mut name_offset = 0u64;
        for _ in 0..num_tables {
            let mut rec = [0u8; 16];
            if file.read_exact(&mut rec).is_err() {
                break;
            }
            if &rec[0..4] == b"name" {
                name_offset = u32::from_be_bytes([rec[8], rec[9], rec[10], rec[11]]) as u64;
                break;
            }
        }
        if name_offset == 0 {
            return None;
        }

        file.seek(SeekFrom::Start(name_offset)).ok()?;
        let mut name_head = [0u8; 6];
        file.read_exact(&mut name_head).ok()?;
        let count = u16::from_be_bytes([name_head[2], name_head[3]]) as usize;
        let string_offset = u16::from_be_bytes([name_head[4], name_head[5]]) as u64;

        let mut candidate: Option<String> = None;
        for _ in 0..count.min(120) {
            let mut nr = [0u8; 12];
            if file.read_exact(&mut nr).is_err() {
                break;
            }
            let platform_id = u16::from_be_bytes([nr[0], nr[1]]);
            let name_id = u16::from_be_bytes([nr[6], nr[7]]);
            let length = u16::from_be_bytes([nr[8], nr[9]]) as usize;
            let str_off = u16::from_be_bytes([nr[10], nr[11]]) as u64;

            if (name_id == 16 || (name_id == 1 && candidate.is_none()))
                && length > 0
                && length < 256
            {
                let cur = file.stream_position().ok()?;
                let target = name_offset + string_offset + str_off;
                if file.seek(SeekFrom::Start(target)).is_ok() {
                    let mut str_buf = vec![0u8; length];
                    if file.read_exact(&mut str_buf).is_ok() {
                        let decoded = if platform_id == 3 || platform_id == 0 {
                            let u16s: Vec<u16> = str_buf
                                .as_chunks::<2>()
                                .0
                                .iter()
                                .map(|c| u16::from_be_bytes([c[0], c[1]]))
                                .collect();
                            String::from_utf16(&u16s).ok()
                        } else {
                            String::from_utf8(str_buf).ok()
                        };
                        if let Some(s) = decoded {
                            let t = s.trim();
                            if !t.is_empty() {
                                candidate = Some(t.to_string());
                                if name_id == 16 {
                                    break;
                                }
                            }
                        }
                    }
                }
                let _ = file.seek(SeekFrom::Start(cur));
            }
        }
        candidate
    }

    pub fn clean_font_name(name: &str) -> String {
        let mut clean = name;
        if let Some(idx) = clean.find('(') {
            clean = &clean[..idx];
        }
        if let Some((first, _)) = clean.split_once('&') {
            clean = first;
        }

        let suffixes = [
            " Bold Italic",
            " Bold",
            " Italic",
            " Light Italic",
            " Light",
            " Fett Kursiv",
            " Fett",
            " Kursiv",
            " Halbfett",
            " Mager",
            " Extra Bold",
            " Demibold",
            " SemiLight",
            " Semibold",
            " Regular",
            " Medium",
            " Black",
            " Heavy",
            " Oblique",
            " Variable",
            " Display",
            " Subhead",
            " Caption",
        ];

        let mut res = clean.trim().to_string();
        for s in suffixes {
            if res.ends_with(s) {
                res = res[..res.len() - s.len()].trim().to_string();
            }
        }
        res
    }

    fn default_novel_fonts() -> &'static [&'static str] {
        &[
            "Arial",
            "Baskerville",
            "Baskerville Old Face",
            "Book Antiqua",
            "Calibri",
            "Cambria",
            "Caslon",
            "Century Gothic",
            "Century Schoolbook",
            "Consolas",
            "Constantia",
            "Courier New",
            "Courier Prime",
            "Franklin Gothic",
            "Garamond",
            "Georgia",
            "Gill Sans",
            "Helvetica",
            "Lucida Bright",
            "Lucida Sans",
            "Minion Pro",
            "Palatino",
            "Palatino Linotype",
            "Segoe UI",
            "Times New Roman",
            "Trebuchet MS",
            "Verdana",
        ]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_clean_font_name() {
        assert_eq!(FontScanner::clean_font_name("Arial (TrueType)"), "Arial");
        assert_eq!(
            FontScanner::clean_font_name("Arial Bold (TrueType)"),
            "Arial"
        );
        assert_eq!(
            FontScanner::clean_font_name("Calibri Light Italic (TrueType)"),
            "Calibri"
        );
        assert_eq!(
            FontScanner::clean_font_name("Baskerville Old Face (TrueType)"),
            "Baskerville Old Face"
        );
    }

    #[test]
    fn test_get_system_fonts_contains_standards() {
        let fonts = FontScanner::get_system_fonts();
        assert!(!fonts.is_empty());
        assert!(fonts.iter().any(|f| f.contains("Arial")));
        assert!(fonts.iter().any(|f| f.contains("Georgia")));
        assert!(fonts.iter().any(|f| f.contains("Baskerville")));
    }
}
