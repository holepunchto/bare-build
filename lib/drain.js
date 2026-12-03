// Runs a generator to completion for its return value, such as one that writes
// to a temporary directory, which nothing it yields outlives.
module.exports = async function drain(generator) {
  let next = await generator.next()

  while (next.done !== true) next = await generator.next()

  return next.value
}
