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
  dlg.innerHTML = `<h2>${j.title}</h2><p class="mute">${j.co}${j.place ? ', ' + j.place : ''}. Only the first part of the description is available here, so some rules may be missing.</p>${readiness(j.title, j.text || '', j.url, id)}<div class="row sec">${S.apps[id] ? '' : `<button data-save="${id}">Save to tracker</button>`}${inQueue(id) ? '' : `<button data-qadd="${id}">Add to queue</button>`}<button data-close>Close</button></div>`;
  dlg.showModal();
}
function jobCard(j, why = '') {
  const p = score(j), ini = (j.co.replace(/&\w+;/g, '')[0] || '?').toUpperCase();
  return `<article class="job"><div class="logo" aria-hidden="true">${ini}</div><div class="body"><h3>${j.title}</h3><div class="meta">${j.co}${j.place ? ', ' + j.place : ''}. Source: ${j.url ? `<a href="${j.url}" target="_blank" rel="noopener">${j.type}</a>` : j.type}</div><div class="tags">${j.skills.map(s => has(s) ? `<mark>${s}${S.proofs[s] ? ' ✓' : ''}</mark>` : `<span>${s}</span>`).join('')}</div>${why}</div><div class="acts"><span class="pct ${p >= 60 ? 'hi' : p >= 30 ? 'mid' : 'lo'}">${p}% match</span><button class="go" data-elig="${j.id}">Check &amp; apply</button><button data-apply="${j.id}">Apply with proof</button>${S.apps[j.id] ? `<span class="chip">${S.apps[j.id]}</span>` : `<button data-save="${j.id}">Save</button>`}${todayIds.includes(j.id) && !inQueue(j.id) ? `<button data-qadd="${j.id}">Add to queue</button>` : ''}${j.rid ? `<button data-report="${j.rid}">Report</button>` : ''}</div></article>`;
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
    todayIds = top.map(p => p.j.id);
    out.innerHTML = `<section class="today"><h2>Today’s 5</h2><p class="mute">Checked ${JOBS.length} jobs. Skipped ${skipped} that failed a rule or showed warning signs.</p>${top.length ? '<div class="row" style="margin-bottom:6px"><button data-qall>Add all to queue</button></div>' : ''}${top.length ? top.map(p => { const ok = p.e.rules.filter(r => r.status === 'pass').length; return jobCard(p.j, `<p class="why">✓ Matches ${p.got.length} of your skills${p.got.length ? ' (' + p.got.join(', ') + ')' : ''}. ${ok ? 'Meets ' + ok + ' rule' + (ok > 1 ? 's' : '') + ' we could read.' : 'No rules could be read, so check the original.'} No scam warning signs found.</p>`); }).join('') : '<p>No jobs passed the checks today. Try a broader location or add more skills.</p>'}</section>`;
  } catch (e) { out.innerHTML = '<div class="panel">Search failed. Check your connection and try again.</div>'; }
}

// ---- Apply queue, helpers, search links, info pages ----
const CONTACT = '';  // put a contact email here to show it on the Privacy page
let todayIds = [];
const inQueue = id => S.queue.includes(id);
function markApplied(id) {
  if (!J(id) && pending && pending.id === id) S.seen[id] = pending; else keep(id);
  S.apps[id] = 'Applied';
  const t = new Date().toISOString().slice(0, 10);
  if (S.day.date !== t) S.day = { date: t, n: 0 };
  S.day.n++; save();
}
const appliedToday = () => (S.day && S.day.date === new Date().toISOString().slice(0, 10)) ? S.day.n : 0;
function queueAdd(id) {
  const j = J(id); if (!j) return;
  S.seen[id] = j; if (!S.queue.includes(id)) S.queue.push(id);
  if (!S.apps[id]) S.apps[id] = 'Saved'; save();
}
function queueHTML() {
  const open = S.queue.filter(id => S.seen[id] && S.apps[id] === 'Saved');
  const n = appliedToday(), lim = +S.limit || 5;
  const head = `<h2>Apply queue</h2><p class="mute">Jobs you chose to apply to, with everything prepared. You check each one and press send yourself. Applymate never sends an application for you.</p><div class="panel"><label>Daily limit<input type="number" min="1" max="30" id="limit" value="${lim}"></label><p class="${n >= lim ? 'warn' : 'mute'}">${n >= lim ? `You have reached today’s limit of ${lim}. Careful applications work better than many rushed ones.` : `Applied today: ${n} of ${lim}`}</p></div>`;
  if (!open.length) return head + '<div class="panel">Nothing in the queue yet. Add jobs from Today’s 5, or from the Check &amp; apply window of any job.</div>';
  return head + open.map(id => {
    const j = S.seen[id], text = j.text || '', r = checkEligibility(rawText(j.title) + '. ' + text, S.profile, new Date());
    const unread = !r.rules.length, flags = scamCheck(text);
    return `<article class="item"><h3>${j.title}</h3><div class="meta">${j.co}${j.deadline ? ' · due ' + j.deadline + daysLeft(j.deadline) : ''}</div>${flags.length ? '<div class="warn">Warning signs found. Read the original carefully.</div>' : ''}${unread ? '<p class="mute">The rules for this job could not be read. Check the original posting first.</p><label><input type="checkbox" data-qok> I have read the original posting</label>' : `<p class="why">${esc(r.verdict)}</p>`}${emailLinks(j.title, text, id) || (j.url ? `<p><a href="${j.url}" target="_blank" rel="noopener">Open the original posting and apply there</a></p>` : '')}<div class="row"><button class="go" data-qdone="${id}" ${unread ? 'disabled' : ''}>I applied</button><button data-qrm="${id}">Remove</button></div></article>`;
  }).join('');
}
function linksHTML() {
  const raw = (q || mine().slice(0, 2).join(' ') || 'jobs').trim(), loc = place || 'Bangladesh';
  const k = encodeURIComponent(raw), l = encodeURIComponent(loc), g = s => 'https://www.google.com/search?q=' + encodeURIComponent(s);
  const a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  return 'Also search on: ' + [a(`https://www.linkedin.com/jobs/search/?keywords=${k}&location=${l}`, 'LinkedIn'), a(`https://www.google.com/search?q=${k}+jobs+${l}&ibp=htl;jobs`, 'Google Jobs'),
    a(g(`site:facebook.com ${raw} job circular ${loc}`), 'Facebook posts'), a(g(`site:bdjobs.com ${raw} ${loc}`), 'BDJobs')].join(' · ') + '. These open in a new tab and show their own results.';
}
function updateLinks() { const el = $('#slinks'); if (el) el.innerHTML = linksHTML(); }
const howHTML = () => `<div class="prose"><h2>How Applymate works</h2><ol><li><b>Set up your profile once.</b> Upload your CV or type your details. They stay in your browser.</li><li><b>Find jobs.</b> Search, or press Today’s 5 to get the best matches, already checked against your details.</li><li><b>Check &amp; apply.</b> For any job or pasted circular you see if you meet the rules, the deadline, the documents to prepare, and any scam warning signs.</li><li><b>Apply yourself.</b> Open the prepared email draft or the original posting. You review and send. Applymate never sends an application for you.</li><li><b>Keep track.</b> Use the Queue for jobs to apply to, and the Tracker for where each application stands.</li></ol><h3>What it does not do</h3><p class="mute">It can’t promise a job or tell you a job is safe. Its eligibility check reads simple text rules and can miss or misread them, so always read the original notice.</p></div>`;
const privacyHTML = () => `<div class="prose"><h2>Privacy</h2><h3>Stays in your browser</h3><p>Your profile (including date of birth, CGPA and other eligibility details), tracker, queue and task answers are saved only in your browser. Your CV file is read in your browser and is not uploaded. To delete this data, clear this site’s data in your browser settings. The Chrome extension keeps a copy of your profile inside the extension until you remove it.</p><h3>What our server receives</h3><p>When you search, the server receives your search words, location and skills to find matching jobs. The job source Careerjet also receives your IP address and browser details, as its rules require. Our hosting provider may keep ordinary server logs.</p><h3>Shared posts</h3><p>A job you share is stored in a database and shown to everyone for 30 days. Don’t include private details. ${CONTACT ? 'To ask for removal, contact ' + esc(CONTACT) + '.' : 'To ask for a post to be removed, use its Report button.'}</p><h3>Other</h3><p>We have no accounts, ads or tracking of our own. When you upload a CV, a small reading tool loads from Cloudflare’s cdnjs, and the page fonts load from Google Fonts. Job listings come from Careerjet, company career pages and remote job boards, and link to the original posting.</p></div>`;
