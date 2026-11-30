cmake_minimum_required(VERSION 4.0)

find_package(cmake-bare REQUIRED PATHS node_modules/cmake-bare)
find_package(cmake-bare-bundle REQUIRED PATHS node_modules/cmake-bare-bundle)
find_package(cmake-fetch REQUIRED PATHS node_modules/cmake-fetch)
find_package(cmake-prelude REQUIRED PATHS node_modules/cmake-prelude)

project(bare_build C)

fetch_package("github:holepunchto/bare@1.38.0")
fetch_package("github:holepunchto/libpath")

bare_target(target)

add_bare_bundle(
  bare_runtime_bundle
  ENTRY lib/runtime.js
  OUT lib/runtime.bundle.h
  BUILTINS lib/builtins.json
)

set(sources
  lib/runtime.c
  lib/runtime.bundle.h
  lib/runtime/apple.h
  lib/runtime/linux.h
  lib/runtime/windows.h
)

if(WIN32)
  file(READ "package.json" pkg)

  string(JSON version GET "${pkg}" version)

  file(READ "lib/runtime.manifest" manifest)

  string(CONFIGURE "${manifest}" manifest)

  file(GENERATE OUTPUT "runtime.manifest" CONTENT "${manifest}" NEWLINE_STYLE WIN32)

  list(APPEND sources "${CMAKE_CURRENT_BINARY_DIR}/runtime.manifest")
endif()

if(IOS)
  set(rpath Frameworks)
elseif(APPLE)
  set(rpath ../Frameworks)
elseif(LINUX)
  set(rpath ../lib)
else()
  set(rpath)
endif()

add_executable_target(
  bare_runtime
  SOURCES
    ${sources}
  FEATURES
    c_std_99
  LINK
    $<LINK_LIBRARY:WHOLE_ARCHIVE,bare::static>
    bare::exports
    rlimit::static
    path::static
  RPATH
    "${rpath}"
  DESTINATION
    ${target}
  EXPORT OFF
)

set_target_properties(
  bare_runtime_executable
  PROPERTIES
  OUTPUT_NAME bare
  BUILD_WITH_INSTALL_RPATH ON
)

link_bare_modules(bare_runtime::executable FROM lib/builtins.json EXCLUDE_FROM bare::static)
