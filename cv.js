// Reads a CV (PDF, DOCX or TXT) in the browser and pulls out profile details.
const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
async function cvText(file) {
  const buf = await file.arrayBuffer(), cdn = 'https://cdnjs.cloudflare.com/ajax/libs/';
  if (/\.pdf$/i.test(file.name)) {
    await load(cdn + 'pdf.js/3.11.174/pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = cdn + 'pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: buf, isEvalSupported: false }).promise;
    let out = '';
    for (let i = 1; i <= pdf.numPages; i++)
      out += (await (await pdf.getPage(i)).getTextContent()).items.map(t => t.str + (t.hasEOL ? '\n' : ' ')).join('') + '\n';
    return out;
  }
  if (/\.docx$/i.test(file.name)) {
    await load(cdn + 'mammoth/1.6.0/mammoth.browser.min.js');
    return (await mammoth.extractRawText({ arrayBuffer: buf })).value;
  }
  return new TextDecoder().decode(buf);
}
function parseCV(text, vocab) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const find = r => (text.match(r) || [''])[0].trim();
  const listed = (text.match(/^\s*(?:technical )?skills\s*[:\-]\s*(.+)$/im) || [])[1];
  const skills = [...(listed ? listed.split(/[,;|]/) : []), ...vocab.filter(s => new RegExp('(?<![\\w.])' + s.replace('.', '\\.') + '(?![\\w+#])', 'i').test(text))].map(s => s.trim()).filter(Boolean);
  const all = {
    name: lines.find(l => /^[A-Za-z][A-Za-z.'\-]*( [A-Za-z][A-Za-z.'\-]*){1,3}$/.test(l) && !/resume|curriculum|profile/i.test(l)),
    email: find(/[\w.+-]+@[\w-]+(\.[\w-]+)+/),
    phone: find(/(\+?\d[\d \-]{8,15}\d)/),
    linkedin: find(/(https?:\/\/)?(www\.)?linkedin\.com\/in\/[\w-]+/i),
    github: find(/(https?:\/\/)?(www\.)?github\.com\/[\w-]+/i),
    education: lines.find(l => /\b(BSc|B\.Sc|MSc|BBA|Bachelor|Diploma|University)\b/i.test(l)),
    skills: [...new Map(skills.map(s => [s.toLowerCase(), s])).values()].join(', ')
  };
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v));
}
