// Vite's URL suffix is not part of the package export. Resolve the real worker
// file so a missing export still fails the dependency gate.
module.exports = {
  resolve: {
    alias: {
      'pdfjs-dist/build/pdf.worker.min.mjs$': require.resolve(
        'pdfjs-dist/build/pdf.worker.min.mjs'
      )
    }
  }
}
