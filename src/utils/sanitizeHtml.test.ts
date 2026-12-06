import { describe, it, expect } from "vitest";
import {
  sanitizeHtml,
  sanitizeHtmlWithRegex,
  sanitizeInlineStyle,
  isSafeUrl,
} from "./sanitizeHtml";

describe("sanitizeHtml", () => {
  describe("Basic XSS & Script Injections", () => {
    it("removes script tags and inline javascript", () => {
      const malicious = `<div>Hello <script>alert('xss')</script><b onclick="alert(1)">World</b></div>`;
      const clean = sanitizeHtml(malicious);
      expect(clean).not.toContain("<script>");
      expect(clean).not.toContain("alert");
      expect(clean).not.toContain("onclick");
      expect(clean).toContain("Hello");
      expect(clean).toContain("World");
    });

    it("removes iframe, object, embed and svg tags", () => {
      const malicious = `<iframe src="evil.com"></iframe><object data="evil.swf"></object><svg onload="alert(1)"><circle /></svg>`;
      const clean = sanitizeHtml(malicious);
      expect(clean).not.toContain("<iframe");
      expect(clean).not.toContain("<object");
      expect(clean).not.toContain("<svg");
      expect(clean).not.toContain("onload");
    });

    it("removes forms and inputs", () => {
      const formHtml = `<form action="http://evil.com/steal"><input name="token" value="secret"/><button>Submit</button></form>`;
      const clean = sanitizeHtml(formHtml);
      expect(clean).not.toContain("<form");
      expect(clean).not.toContain("<input");
    });
  });

  describe("URL & Link Validation", () => {
    it("allows safe http, https, mailto and anchor hrefs", () => {
      expect(isSafeUrl("https://example.com/story")).toBe(true);
      expect(isSafeUrl("http://example.com")).toBe(true);
      expect(isSafeUrl("mailto:author@miranovel.com")).toBe(true);
      expect(isSafeUrl("#chapter1")).toBe(true);
    });

    it("rejects dangerous URL schemes in href", () => {
      expect(isSafeUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeUrl("vbscript:msgbox(1)")).toBe(false);
      expect(isSafeUrl("data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==")).toBe(false);

      const html = `<a href="javascript:alert('xss')">Klick mich</a>`;
      const clean = sanitizeHtml(html);
      expect(clean).not.toContain("javascript:");
      expect(clean).not.toContain("href");
      expect(clean).toContain("Klick mich");
    });
  });

  describe("CSS & Style Sanitization", () => {
    it("removes CSS expression, url(), and behavior vectors", () => {
      expect(sanitizeInlineStyle("background: url('javascript:alert(1)')")).toBe("");
      expect(sanitizeInlineStyle("width: expression(alert(1))")).toBe("");
      expect(sanitizeInlineStyle("behavior: url(x.htc)")).toBe("");
      expect(sanitizeInlineStyle("@import url('evil.css')")).toBe("");
    });

    it("preserves safe typographical and layout CSS properties", () => {
      const safeStyle = "color: #333333; font-size: 12pt; text-align: justify; line-height: 1.5";
      const clean = sanitizeInlineStyle(safeStyle);
      expect(clean).toContain("color: #333333");
      expect(clean).toContain("font-size: 12pt");
      expect(clean).toContain("text-align: justify");
      expect(clean).toContain("line-height: 1.5");
    });

    it("sanitizes style attribute inside HTML tags", () => {
      const dirty = `<p style="color: red; background: url(javascript:evil())">Gefärbter Text</p>`;
      const clean = sanitizeHtml(dirty);
      expect(clean).not.toContain("javascript:");
      expect(clean).not.toContain("url(");
      expect(clean).toContain("Gefärbter Text");
    });
  });

  describe("Formatting Preservation", () => {
    it("preserves safe typography and formatting tags", () => {
      const safe = `<div class="compile-preview-doc font-serif"><h1>Titel</h1><p>Absatz mit <b>Fett</b> und <i>Kursiv</i>.</p><blockquote>Zitat</blockquote></div>`;
      const clean = sanitizeHtml(safe);
      expect(clean).toContain("<h1>Titel</h1>");
      expect(clean).toContain("<b>Fett</b>");
      expect(clean).toContain("<i>Kursiv</i>");
      expect(clean).toContain("<blockquote>Zitat</blockquote>");
    });

    it("handles tables and list tags cleanly", () => {
      const tableHtml = `<table><thead><tr><th>Titel</th></tr></thead><tbody><tr><td>Kapitel 1</td></tr></tbody></table>`;
      const clean = sanitizeHtml(tableHtml);
      expect(clean).toContain("<table>");
      expect(clean).toContain("<th>Titel</th>");
      expect(clean).toContain("<td>Kapitel 1</td>");
    });
  });

  describe("Regex Fallback", () => {
    it("enforces tag whitelist and strips forbidden tags in regex mode", () => {
      const input = `<div>Erlaubt</div><marquee>Verboten</marquee><iframe src="evil.com"></iframe>`;
      const clean = sanitizeHtmlWithRegex(input);
      expect(clean).toContain("<div>Erlaubt</div>");
      expect(clean).not.toContain("<marquee>");
      expect(clean).not.toContain("<iframe");
    });

    it("removes on-events and dangerous URLs in regex mode", () => {
      const input = `<p onclick="evil()" style="color: blue">Text</p><a href="javascript:alert(1)">Link</a>`;
      const clean = sanitizeHtmlWithRegex(input);
      expect(clean).not.toContain("onclick");
      expect(clean).not.toContain("javascript:");
      expect(clean).toContain("<p style=\"color: blue\">Text</p>");
      expect(clean).toContain("<a>Link</a>");
    });
  });
});
