/**
 * JSON for a <script type="application/ld+json"> block.
 *
 * JSON.stringify leaves "<", ">" and "&" as they are, so a business name such
 * as `</script><script>…` would end the block and run as code on the page.
 * Writing those characters as \u escapes keeps the JSON identical for search
 * engines while making it impossible to break out of the script tag.
 */
export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
