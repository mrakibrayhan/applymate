// Today's 5, circular-to-apply-ready, apply by email, and the job card.
const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const rawText = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
function parseDeadline(t) {
  const m = t.match(/(?:deadline|last date|apply (?:by|before)|on or before|not later than|until)[^.]{0,50}?(\d{1,2})(?:st|nd|rd|th)?[\s\-\/]+([A-Za-z]{3,9}|\d{1,2})[\s,\-\/]+(\d{4})/i);
  if (!m) return null;
  const mo = isNaN(m[2]) ? MON[m[2].toLowerCase().slice(0, 3)] : +m[2] - 1;
  if (mo === undefined || +m[1] > 31) return null;
  return new Date(Date.UTC(+m[3], mo, +m[1])).toISOString().slice(0, 10);
}
const daysLeft = iso => { const n = Math.ceil((new Date(iso) - Date.now()) / 864e5); return n < 0 ? ' (passed)' : ` (${n} days left)`; };
function documents(t) {
  const d = ['Updated CV'];
  if (/photo/i.test(t)) d.push('Passport-size photo');
  if (/\bNID\b|national id/i.test(t)) d.push('NID copy');
  if (/certificate|testimonial|transcript|mark ?sheet/i.test(t)) d.push('Academic certificates and transcripts');
  if (/experience (certificate|letter)|\d\s*years?[^.]{0,30}experience/i.test(t)) d.push('Experience certificate or letter');
  if (/portfolio/i.test(t)) d.push('Portfolio or work samples');
  if (/cover letter/i.test(t)) d.push('Cover letter');
  if (/expected salary/i.test(t)) d.push('Your expected salary');
  return d;
}
function emailLinks(title, text, id) {
  const to = (text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/) || [])[0];
  if (!to) return '';
  const p = S.profile, t = rawText(title);
  const subj = ((text.match(/subject\s*(?:line)?\s*[:\-]\s*["“]?([^"”.\n]{4,80})/i) || [])[1] || 'Application for ' + t).trim();
  const body = `Dear Hiring Manager,\n\nI am writing to apply for the position of ${t}. ${p.education ? 'I hold ' + p.education + '. ' : ''}${p.skills ? 'My skills include ' + p.skills + '. ' : ''}I have attached my CV for your review.\n\nThank you for your time.\n\nSincerely,\n${p.name || ''}\n${[p.phone, p.email].filter(Boolean).join(' | ')}`;
  const q = `subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
  return `<div class="sec"><h3>Apply by email</h3><p>Send to <b>${esc(to)}</b>. Subject: <b>${esc(subj)}</b></p><div class="row"><a href="https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&${q}" target="_blank" rel="noopener" data-mailed="${id}"><button class="go">Open in Gmail</button></a><a href="mailto:${encodeURIComponent(to)}?${q}" data-mailed="${id}"><button>Open in mail app</button></a></div><p class="mute">The draft opens for you to check. Attach your CV before sending, because websites can’t attach files.</p></div>`;
}
function readiness(title, text, url, id, cutoff) {
  const r = checkEligibility(rawText(title) + '. ' + text, S.profile, cutoff || new Date());
  const flags = scamCheck(text), dl = parseDeadline(text);
  return `<div class="sec"><h3>Are you eligible?</h3>${resultHTML(r)}</div>`
    + (flags.length ? `<div class="warn"><b>Warning signs. Check before you share anything.</b><ul>${flags.map(f => `<li>${f.why}: “${esc(f.line)}”</li>`).join('')}</ul></div>` : '')
    + `<div class="sec"><h3>Deadline</h3><p>${dl ? `<b>${dl}</b>${daysLeft(dl)}` : 'No deadline found. Check the original.'}</p></div>`
    + `<div class="sec"><h3>Documents to prepare</h3><ul>${documents(text).map(x => `<li>${x}</li>`).join('')}</ul></div>`
    + (emailLinks(title, text, id) || (url ? `<div class="sec"><h3>Apply</h3><p><a href="${url}" target="_blank" rel="noopener">Open the original posting and apply there</a></p></div>` : ''));
}
let pending = null;
function readyFromForm() {
  const text = $('#ctext').value.trim();
  if (!text) { $('#cres').textContent = 'Paste or choose a circular first.'; return; }
  const title = ($('#ctitle').value.trim() || text.split('\n')[0].slice(0, 60)), dl = parseDeadline(text);
  pending = { id: 'c' + Date.now(), title: esc(title), co: 'Circular', place: '', type: 'Circular', url: '', skills: [], text, deadline: dl };
  $('#cres').innerHTML = readiness(pending.title, text, '', pending.id, $('#cutoff').value ? new Date($('#cutoff').value) : null)
    + `<div class="row sec"><button data-savec>Save to tracker</button></div>`;
}
function showReady(id) {
  const j = J(id);
  dlg.innerHTML = `<h2>${j.title}</h2><p class="mute">${j.co}${j.place ? ', ' + j.place : ''}. Only the first part of the description is available here, so some rules may be missing.</p>${readiness(j.title, j.text || '', j.url, id)}<div class="row sec">${S.apps[id] ? '' : `<button data-save="${id}">Save to tracker</button>`}<button data-close>Close</button></div>`;
  dlg.showModal();
}
function jobCard(j, why = '') {
  const p = score(j), ini = (j.co.replace(/&\w+;/g, '')[0] || '?').toUpperCase();
  return `<article class="job"><div class="logo" aria-hidden="true">${ini}</div><div class="body"><h3>${j.title}</h3><div class="meta">${j.co}${j.place ? ', ' + j.place : ''}. Source: ${j.url ? `<a href="${j.url}" target="_blank" rel="noopener">${j.type}</a>` : j.type}</div><div class="tags">${j.skills.map(s => has(s) ? `<mark>${s}${S.proofs[s] ? ' ✓' : ''}</mark>` : `<span>${s}</span>`).join('')}</div>${why}</div><div class="acts"><span class="pct ${p >= 60 ? 'hi' : p >= 30 ? 'mid' : 'lo'}">${p}% match</span><button class="go" data-elig="${j.id}">Check &amp; apply</button><button data-apply="${j.id}">Apply with proof</button>${S.apps[j.id] ? `<span class="chip">${S.apps[j.id]}</span>` : `<button data-save="${j.id}">Save</button>`}${j.rid ? `<button data-report="${j.rid}">Report</button>` : ''}</div></article>`;
}
async function todays5() {
  const out = $('#today'), sk = mine().slice(0, 3);
  if (!sk.length) { out.innerHTML = '<div class="panel">Add your skills on the <a href="#profile">Profile page</a> first. Today’s 5 uses them to pick jobs.</div>'; return; }
  out.innerHTML = '<div class="panel">Building your list…</div>';
  try {
    const rs = await Promise.all(sk.map(s => fetch('/api/jobs?' + new URLSearchParams({ q: s, loc: place, skills: S.profile.skills })).then(r => r.json())));
    const all = new Map(); rs.flatMap(d => d.jobs).forEach(j => all.set(j.id, safe(j)));
    JOBS = [...all.values()];
    let skipped = 0; const picks = [];
    for (const j of JOBS) {
      const text = rawText(j.title) + '. ' + (j.text || ''), e = checkEligibility(text, S.profile, new Date());
      if (e.rules.some(r => r.status === 'fail') || scamCheck(text).length) { skipped++; continue; }
      picks.push({ j, e, got: j.skills.filter(has) });
    }
    picks.sort((a, b) => b.got.length - a.got.length || score(b.j) - score(a.j));
    const top = picks.slice(0, 5);
    out.innerHTML = `<section class="today"><h2>Today’s 5</h2><p class="mute">Checked ${JOBS.length} jobs. Skipped ${skipped} that failed a rule or showed warning signs.</p>${top.length ? top.map(p => { const ok = p.e.rules.filter(r => r.status === 'pass').length; return jobCard(p.j, `<p class="why">✓ Matches ${p.got.length} of your skills${p.got.length ? ' (' + p.got.join(', ') + ')' : ''}. ${ok ? 'Meets ' + ok + ' rule' + (ok > 1 ? 's' : '') + ' we could read.' : 'No rules could be read, so check the original.'} No scam warning signs found.</p>`); }).join('') : '<p>No jobs passed the checks today. Try a broader location or add more skills.</p>'}</section>`;
  } catch (e) { out.innerHTML = '<div class="panel">Search failed. Check your connection and try again.</div>'; }
}
