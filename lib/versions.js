// Compares versions made of dot separated numbers, such as '14.4' and
// '10.0.19045.0', or a single number, such as the Android SDK level 31.
exports.compare = function compare(a, b) {
  const x = String(a).split('.').map(Number)
  const y = String(b).split('.').map(Number)

  for (let i = 0, n = Math.max(x.length, y.length); i < n; i++) {
    const d = (x[i] || 0) - (y[i] || 0)

    if (d !== 0) return d < 0 ? -1 : 1
  }

  return 0
}
