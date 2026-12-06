using System.Collections.Generic;

namespace MiraNovel.Portable
{
    static class MimeTypes
    {
        private static readonly Dictionary<string, string> Types = new Dictionary<string, string>
        {
            { ".html", "text/html; charset=utf-8" },
            { ".js", "application/javascript; charset=utf-8" },
            { ".mjs", "application/javascript; charset=utf-8" },
            { ".css", "text/css; charset=utf-8" },
            { ".json", "application/json; charset=utf-8" },
            { ".png", "image/png" },
            { ".jpg", "image/jpeg" },
            { ".jpeg", "image/jpeg" },
            { ".svg", "image/svg+xml" },
            { ".ico", "image/x-icon" },
            { ".woff2", "font/woff2" },
            { ".woff", "font/woff" },
            { ".ttf", "font/ttf" },
            { ".otf", "font/otf" }
        };

        public static string Get(string ext)
        {
            string mime;
            return Types.TryGetValue(ext, out mime) ? mime : "application/octet-stream";
        }
    }
}
