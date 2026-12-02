// Serialises structured data (JSON-LD) for a <script type="application/ld+json"> tag.
//
// JSON.stringify alone is NOT safe inside a <script> element: a value such as
// `</script><script>alert(1)</script>` in a trip name or operator description
// closes the tag and runs as code for every visitor (bug B1). Escaping `<`, `>`
// and `&` as unicode escapes keeps the JSON identical for parsers while making
// it impossible to break out of the script element. The line/paragraph
// separators (U+2028/U+2029) are escaped so older engines never treat them as
// line terminators.
const LINE_SEP = String.fromCharCode(0x2028);
const PARA_SEP = String.fromCharCode(0x2029);

const ESCAPES = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  [LINE_SEP]: "\\u2028",
  [PARA_SEP]: "\\u2029",
};

const UNSAFE_CHARS = new RegExp("[<>&" + LINE_SEP + PARA_SEP + "]", "g");

export function safeJsonLd(value) {
  const json = JSON.stringify(value ?? null);
  return (json ?? "null").replace(UNSAFE_CHARS, (ch) => ESCAPES[ch]);
}
