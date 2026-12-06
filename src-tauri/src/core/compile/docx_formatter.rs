use super::markup::Inline;
use super::models::{CompileOptions, CompilePreset};

const COMMON_STYLES: &str = r#"  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="Heading 2"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:jc w:val="left"/><w:spacing w:before="480" w:after="240"/><w:ind w:firstLine="0"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="30"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="Heading 3"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:jc w:val="left"/><w:spacing w:before="360" w:after="180"/><w:ind w:firstLine="0"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="26"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Quote">
    <w:name w:val="Quote"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:ind w:left="720" w:right="720" w:firstLine="0"/></w:pPr>
    <w:rPr><w:i/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Code">
    <w:name w:val="Code"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:line="240" w:lineRule="auto" w:after="120"/><w:ind w:left="360" w:firstLine="0"/></w:pPr>
    <w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/><w:sz w:val="20"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="ListParagraph">
    <w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:line="360" w:lineRule="auto" w:after="0"/><w:ind w:left="720" w:hanging="360" w:firstLine="0"/></w:pPr>
  </w:style>
"#;

pub fn styles_xml(options: &CompileOptions) -> String {
    let base = match options.preset {
        CompilePreset::PaperbackKdp => {
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n\
            <w:styles xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">\n\
              <w:style w:type=\"paragraph\" w:default=\"1\" w:styleId=\"Normal\">\n\
                <w:name w:val=\"Normal\"/><w:qFormat/>\n\
                <w:pPr><w:spacing w:line=\"480\" w:lineRule=\"auto\" w:after=\"0\"/><w:ind w:firstLine=\"720\"/></w:pPr>\n\
                <w:rPr><w:rFonts w:ascii=\"Cormorant Garamond\" w:hAnsi=\"Cormorant Garamond\" w:eastAsia=\"Cormorant Garamond\" w:cs=\"Cormorant Garamond\"/><w:sz w:val=\"24\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"BodyText\">\n\
                <w:name w:val=\"Body Text\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:spacing w:line=\"480\" w:lineRule=\"auto\" w:after=\"0\"/><w:ind w:firstLine=\"720\"/></w:pPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"Heading1\">\n\
                <w:name w:val=\"Heading 1\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"1440\" w:after=\"720\"/><w:ind w:firstLine=\"0\"/></w:pPr>\n\
                <w:rPr><w:b/><w:sz w:val=\"36\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"SceneBreak\">\n\
                <w:name w:val=\"Scene Break\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"480\" w:after=\"480\"/><w:ind w:firstLine=\"0\"/></w:pPr>\n\
                <w:rPr><w:sz w:val=\"24\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"Title\">\n\
                <w:name w:val=\"Title\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"2880\" w:after=\"480\"/><w:ind w:firstLine=\"0\"/></w:pPr>\n\
                <w:rPr><w:b/><w:sz w:val=\"48\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"Subtitle\">\n\
                <w:name w:val=\"Subtitle\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:after=\"240\"/><w:ind w:firstLine=\"0\"/></w:pPr>\n\
                <w:rPr><w:i/><w:sz w:val=\"28\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"Author\">\n\
                <w:name w:val=\"Author\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"960\" w:after=\"240\"/><w:ind w:firstLine=\"0\"/></w:pPr>\n\
                <w:rPr><w:sz w:val=\"24\"/></w:rPr>\n\
              </w:style>\n\
            </w:styles>".to_string()
        }
        _ => {
            // Standard / E-Book Preset (Beispiel: Courier New, kein Einzug)
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n\
            <w:styles xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">\n\
              <w:style w:type=\"paragraph\" w:default=\"1\" w:styleId=\"Normal\">\n\
                <w:name w:val=\"Normal\"/><w:qFormat/>\n\
                <w:pPr><w:spacing w:line=\"360\" w:lineRule=\"auto\" w:after=\"0\"/></w:pPr>\n\
                <w:rPr><w:rFonts w:ascii=\"Courier New\" w:hAnsi=\"Courier New\"/><w:sz w:val=\"24\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"BodyText\">\n\
                <w:name w:val=\"Body Text\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:spacing w:line=\"360\" w:lineRule=\"auto\" w:after=\"0\"/></w:pPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"Heading1\">\n\
                <w:name w:val=\"Heading 1\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"480\" w:after=\"240\"/></w:pPr>\n\
                <w:rPr><w:b/><w:sz w:val=\"36\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"SceneBreak\">\n\
                <w:name w:val=\"Scene Break\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"240\" w:after=\"240\"/></w:pPr>\n\
                <w:rPr><w:sz w:val=\"24\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"Title\">\n\
                <w:name w:val=\"Title\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"2880\" w:after=\"480\"/></w:pPr>\n\
                <w:rPr><w:b/><w:sz w:val=\"48\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"Subtitle\">\n\
                <w:name w:val=\"Subtitle\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:after=\"240\"/></w:pPr>\n\
                <w:rPr><w:i/><w:sz w:val=\"28\"/></w:rPr>\n\
              </w:style>\n\
              <w:style w:type=\"paragraph\" w:styleId=\"Author\">\n\
                <w:name w:val=\"Author\"/><w:basedOn w:val=\"Normal\"/>\n\
                <w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"960\" w:after=\"240\"/></w:pPr>\n\
                <w:rPr><w:sz w:val=\"24\"/></w:rPr>\n\
              </w:style>\n\
            </w:styles>".to_string()
        }
    };

    base.replace("</w:styles>", &format!("{COMMON_STYLES}</w:styles>"))
}

pub fn sect_pr(options: &CompileOptions) -> String {
    match options.preset {
        CompilePreset::PaperbackKdp => "<w:sectPr>\n\
              <w:pgSz w:w=\"8390\" w:h=\"11906\"/>\n\
              <w:pgMar w:top=\"1440\" w:right=\"1440\" w:bottom=\"1440\" w:left=\"1440\"/>\n\
            </w:sectPr>\n"
            .to_string(),
        _ => "<w:sectPr>\n\
              <w:pgSz w:w=\"11906\" w:h=\"16838\"/>\n\
              <w:pgMar w:top=\"1701\" w:right=\"1701\" w:bottom=\"1701\" w:left=\"1417\"/>\n\
            </w:sectPr>\n"
            .to_string(),
    }
}

pub fn p_style(style_id: &str, text: &str) -> String {
    format!(
        "<w:p><w:pPr><w:pStyle w:val=\"{}\"/></w:pPr><w:r><w:t xml:space=\"preserve\">{}</w:t></w:r></w:p>\n",
        style_id,
        escape_xml(text)
    )
}

pub fn p_inlines(style_id: &str, inlines: &[Inline]) -> String {
    let runs_xml = render_inlines_xml(inlines, false, false, false);
    format!(
        "<w:p><w:pPr><w:pStyle w:val=\"{}\"/></w:pPr>{}</w:p>\n",
        style_id, runs_xml
    )
}

fn render_inlines_xml(inlines: &[Inline], is_bold: bool, is_italic: bool, is_code: bool) -> String {
    let mut result = String::new();
    for inline in inlines {
        match inline {
            Inline::Text { text } => {
                result.push_str(&build_run(text, is_bold, is_italic, is_code));
            }
            Inline::Bold { content } => {
                result.push_str(&render_inlines_xml(content, true, is_italic, is_code));
            }
            Inline::Italic { content } => {
                result.push_str(&render_inlines_xml(content, is_bold, true, is_code));
            }
            Inline::Code { text } => {
                result.push_str(&build_run(text, is_bold, is_italic, true));
            }
            Inline::Link { href, content } => {
                result.push_str(&render_inlines_xml(content, is_bold, is_italic, is_code));
                if !href.is_empty() {
                    result.push_str(&build_run(&format!(" ({href})"), is_bold, is_italic, false));
                }
            }
            Inline::LineBreak => result.push_str("<w:r><w:br/></w:r>"),
        }
    }
    result
}

fn build_run(text: &str, is_bold: bool, is_italic: bool, is_code: bool) -> String {
    let mut rpr = String::new();
    if is_bold {
        rpr.push_str("<w:b/>");
    }
    if is_italic {
        rpr.push_str("<w:i/>");
    }
    if is_code {
        rpr.push_str(
            "<w:rFonts w:ascii=\"Courier New\" w:hAnsi=\"Courier New\" w:cs=\"Courier New\"/><w:sz w:val=\"20\"/>",
        );
    }

    let rpr_xml = if rpr.is_empty() {
        String::new()
    } else {
        format!("<w:rPr>{}</w:rPr>", rpr)
    };

    format!(
        "<w:r>{}<w:t xml:space=\"preserve\">{}</w:t></w:r>",
        rpr_xml,
        escape_xml(text)
    )
}

pub fn escape_xml(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&apos;")
}
