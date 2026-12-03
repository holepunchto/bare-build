const entities = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
}

// Escapes the strings in `value`, including those in its arrays and objects,
// so that they can be inserted into XML as text or attribute values.
module.exports = function escapeXML(value) {
  if (typeof value === 'string') return value.replace(/[&<>"']/g, (c) => entities[c])

  if (Array.isArray(value)) return value.map(escapeXML)

  if (typeof value === 'object' && value !== null) {
    const result = {}

    for (const [key, entry] of Object.entries(value)) result[key] = escapeXML(entry)

    return result
  }

  return value
}
