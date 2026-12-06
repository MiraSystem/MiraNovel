/// Dekodiert ein Windows-1252 (CP1252) Byte in das entsprechende Unicode-Zeichen.
pub fn decode_cp1252_byte(b: u8) -> char {
    match b {
        0x80 => '\u{20AC}', // Euro
        0x82 => '\u{201A}', // Einfaches Anführungszeichen unten
        0x83 => '\u{0192}', // Florin
        0x84 => '\u{201E}', // Doppeltes Anführungszeichen unten
        0x85 => '\u{2026}', // Auslassungspunkte
        0x86 => '\u{2020}', // Kreuz
        0x87 => '\u{2021}', // Doppelkreuz
        0x88 => '\u{02C6}', // Zirkumflex
        0x89 => '\u{2030}', // Promille
        0x8A => '\u{0160}', // S mit Caron
        0x8B => '\u{2039}', // Einfaches Guillemet links
        0x8C => '\u{0152}', // Ligatur OE
        0x8E => '\u{017D}', // Z mit Caron
        0x91 => '\u{2018}', // Einfaches Anführungszeichen links
        0x92 => '\u{2019}', // Einfaches Anführungszeichen rechts
        0x93 => '\u{201C}', // Doppeltes Anführungszeichen links
        0x94 => '\u{201D}', // Doppeltes Anführungszeichen rechts
        0x95 => '\u{2022}', // Aufzählungspunkt
        0x96 => '\u{2013}', // Halbgeviertstrich (Gedankenstrich)
        0x97 => '\u{2014}', // Geviertstrich
        0x98 => '\u{02DC}', // Kleine Tilde
        0x99 => '\u{2122}', // Trademark
        0x9A => '\u{0161}', // s mit Caron
        0x9B => '\u{203A}', // Einfaches Guillemet rechts
        0x9C => '\u{0153}', // Ligatur oe
        0x9E => '\u{017E}', // z mit Caron
        0x9F => '\u{0178}', // Y mit Trema
        _ => b as char,     // 0x00..0x7F (ASCII) und 0xA0..0xFF (ISO-8859-1)
    }
}
