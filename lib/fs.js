const path = require('path')
const fs = require('fs')
const os = require('os')

exports.rm = async function rm(name) {
  return new Promise((resolve, reject) => {
    fs.rm(name, { force: true, recursive: true }, (err) => {
      err ? reject(err) : resolve()
    })
  })
}

exports.cp = async function cp(src, dest) {
  return new Promise((resolve, reject) => {
    fs.cp(src, dest, { force: true, recursive: true, verbatimSymlinks: true }, (err) => {
      err ? reject(err) : resolve()
    })
  })
}

exports.chmod = async function chmod(name, mode) {
  return new Promise((resolve, reject) => {
    fs.chmod(name, mode, (err) => {
      err ? reject(err) : resolve()
    })
  })
}

exports.copyFile = async function copyFile(src, dest) {
  return new Promise((resolve, reject) => {
    fs.copyFile(src, dest, (err) => {
      err ? reject(err) : resolve()
    })
  })
}

exports.writeFile = async function writeFile(name, data) {
  return new Promise((resolve, reject) => {
    fs.writeFile(name, data, (err) => {
      err ? reject(err) : resolve()
    })
  })
}

exports.readFile = async function readFile(name) {
  return new Promise((resolve, reject) => {
    fs.readFile(name, (err, data) => {
      err ? reject(err) : resolve(data)
    })
  })
}

exports.renameFile = async function renameFile(src, dest) {
  return new Promise((resolve, reject) => {
    fs.rename(src, dest, (err) => {
      err ? reject(err) : resolve()
    })
  })
}

exports.symlink = async function symlink(target, path) {
  await exports.rm(path)

  return new Promise((resolve, reject) => {
    fs.symlink(target, path, (err) => {
      err ? reject(err) : resolve()
    })
  })
}

exports.makeDir = async function makeDir(name) {
  return new Promise((resolve, reject) => {
    fs.mkdir(name, { recursive: true }, (err) => {
      err ? reject(err) : resolve()
    })
  })
}

exports.openDir = async function openDir(name) {
  return new Promise((resolve, reject) => {
    fs.opendir(name, (err, dir) => {
      err ? reject(err) : resolve(dir)
    })
  })
}

exports.tempDir = async function tempDir() {
  const name = Math.random().toString(16).slice(2)

  return new Promise((resolve, reject) => {
    fs.realpath(os.tmpdir(), (err, dir) => {
      if (err) return reject(err)

      dir = path.join(dir, `bare-build-${name}`)

      fs.mkdir(dir, { recursive: true }, (err) => {
        err ? reject(err) : resolve(dir)
      })
    })
  })
}

exports.isFile = async function isFile(name) {
  return new Promise((resolve) => {
    fs.stat(name, (err, stat) => {
      resolve(err === null && stat.isFile())
    })
  })
}

exports.realPath = async function realPath(name) {
  return new Promise((resolve, reject) => {
    fs.realpath(name, (err, resolved) => {
      err ? reject(err) : resolve(resolved)
    })
  })
}
