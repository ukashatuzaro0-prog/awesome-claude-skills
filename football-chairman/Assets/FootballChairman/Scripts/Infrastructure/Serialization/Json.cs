using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace FootballChairman.Infrastructure
{
    /// <summary>
    /// Small reader for our own data files: objects, arrays, strings, integers and booleans. The simulation
    /// assembly has no Unity reference, so JsonUtility is not available to it.
    /// </summary>
    public sealed class Json
    {
        private readonly object _value;
        private readonly string _path;
        private Json(object value, string path) { _value = value; _path = path; }

        public static Json Parse(string text)
        {
            int pos = 0;
            var value = ReadValue(text, ref pos);
            SkipSpace(text, ref pos);
            if (pos != text.Length) throw Error(text, pos, "unexpected content after the end");
            return new Json(value, "$");
        }

        public Json this[string key] =>
            _value is Dictionary<string, object> d && d.TryGetValue(key, out var v)
                ? new Json(v, _path + "." + key)
                : throw new FormatException($"{_path} has no '{key}'.");

        public IReadOnlyList<Json> Items
        {
            get
            {
                var list = _value as List<object> ?? throw Wrong("a list");
                var items = new List<Json>();
                for (int i = 0; i < list.Count; i++) items.Add(new Json(list[i], $"{_path}[{i}]"));
                return items;
            }
        }

        public string Text => _value as string ?? throw Wrong("text");
        public int Int => _value is long n ? checked((int)n) : throw Wrong("a whole number");
        public IReadOnlyList<string> Texts
        {
            get { var r = new List<string>(); foreach (var i in Items) r.Add(i.Text); return r; }
        }

        private FormatException Wrong(string expected) => new FormatException($"{_path} should be {expected}.");
        private static FormatException Error(string s, int pos, string problem)
        {
            int line = 1;
            for (int i = 0; i < pos && i < s.Length; i++) if (s[i] == '\n') line++;
            return new FormatException($"JSON line {line}: {problem}.");
        }

        private static void SkipSpace(string s, ref int pos)
        {
            while (pos < s.Length && (s[pos] == ' ' || s[pos] == '\t' || s[pos] == '\r' || s[pos] == '\n')) pos++;
        }

        private static char Peek(string s, ref int pos)
        {
            SkipSpace(s, ref pos);
            return pos < s.Length ? s[pos] : throw Error(s, pos, "unexpected end");
        }

        private static void Expect(string s, ref int pos, char c)
        {
            if (Peek(s, ref pos) != c) throw Error(s, pos, $"expected '{c}'");
            pos++;
        }

        private static object ReadValue(string s, ref int pos)
        {
            char c = Peek(s, ref pos);
            if (c == '{')
            {
                var map = new Dictionary<string, object>();
                pos++;
                if (Peek(s, ref pos) == '}') { pos++; return map; }
                while (true)
                {
                    Peek(s, ref pos);
                    string key = ReadString(s, ref pos);
                    Expect(s, ref pos, ':');
                    if (map.ContainsKey(key)) throw Error(s, pos, $"duplicate key '{key}'");
                    map[key] = ReadValue(s, ref pos);
                    if (Peek(s, ref pos) == ',') { pos++; continue; }
                    Expect(s, ref pos, '}');
                    return map;
                }
            }
            if (c == '[')
            {
                var list = new List<object>();
                pos++;
                if (Peek(s, ref pos) == ']') { pos++; return list; }
                while (true)
                {
                    list.Add(ReadValue(s, ref pos));
                    if (Peek(s, ref pos) == ',') { pos++; continue; }
                    Expect(s, ref pos, ']');
                    return list;
                }
            }
            if (c == '"') return ReadString(s, ref pos);
            int start = pos;
            while (pos < s.Length && (char.IsLetterOrDigit(s[pos]) || s[pos] == '-' || s[pos] == '.' || s[pos] == '+')) pos++;
            string word = s.Substring(start, pos - start);
            if (word == "true") return true;
            if (word == "false") return false;
            if (long.TryParse(word, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out long n)) return n;
            throw Error(s, start, $"cannot read '{word}' (numbers must be whole)");
        }

        private static string ReadString(string s, ref int pos)
        {
            if (s[pos] != '"') throw Error(s, pos, "expected text in quotes");
            var sb = new StringBuilder();
            for (pos++; pos < s.Length; pos++)
            {
                char c = s[pos];
                if (c == '"') { pos++; return sb.ToString(); }
                if (c != '\\') { sb.Append(c); continue; }
                if (++pos >= s.Length) break;
                switch (s[pos])
                {
                    case 'n': sb.Append('\n'); break;
                    case 't': sb.Append('\t'); break;
                    case '"': case '\\': case '/': sb.Append(s[pos]); break;
                    default: throw Error(s, pos, $"unsupported escape '\\{s[pos]}'");
                }
            }
            throw Error(s, pos, "text is not closed");
        }
    }
}
