/* Reads the text of a PDF, DOCX or TXT resume in the browser. Nothing is uploaded. */

async function readPdf(file) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    pages.push(items.map(t => t.str + (t.hasEOL ? '\n' : '')).join(''));
  }
  return pages.join('\n');
}

/* A .docx is a zip; the body text is word/document.xml. */
async function readDocx(file) {
  const buf = await file.arrayBuffer();
  const view = new DataView(buf);
  let end = buf.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Not a DOCX file');
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLen = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, at + 46, nameLen));
    if (name === 'word/document.xml') {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      let blob = new Blob([new Uint8Array(buf, start, size)]);
      if (method === 8) blob = await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
      const xml = new DOMParser().parseFromString(await blob.text(), 'application/xml');
      return [...xml.getElementsByTagName('w:p')]
        .map(p => [...p.getElementsByTagName('w:t')].map(t => t.textContent).join(''))
        .join('\n');
    }
    at += 46 + nameLen + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  throw new Error('No text found in DOCX');
}

export async function readResume(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return readPdf(file);
  if (ext === 'docx') return readDocx(file);
  if (ext === 'txt') return file.text();
  throw new Error('Unsupported file type');
}
