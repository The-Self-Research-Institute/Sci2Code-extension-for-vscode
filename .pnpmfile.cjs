// pnpm install hooks. Keep this file small and documented: it changes the dependency graph.

/**
 * @prisma/client declares the Prisma CLI (`prisma`) and `typescript` as OPTIONAL peers. In this
 * workspace both exist as dev tooling, so pnpm would link them as peers of the runtime client and
 * `pnpm deploy --prod` would ship the whole CLI toolchain (~200 MB) in the backend image.
 * The generated client only needs `@prisma/client/runtime/*`, so these optional peers are dropped.
 */
function readPackage(pkg) {
  if (pkg.name === '@prisma/client') {
    for (const peer of ['prisma', 'typescript']) {
      // pnpm treats a peerDependenciesMeta entry alone as an optional peer, so remove both.
      delete pkg.peerDependencies?.[peer];
      delete pkg.peerDependenciesMeta?.[peer];
    }
  }
  return pkg;
}

module.exports = { hooks: { readPackage } };
