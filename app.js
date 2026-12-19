let JOBS=[],note='Add your skills in Profile, then press Find jobs.';
let COMM=[];
const J=id=>JOBS.find(j=>j.id===id)||COMM.find(j=>j.id===id)||S.seen[id];
const keep=id=>{const j=J(id);if(j)S.seen[id]=j};
let S={profile:{name:'',email:'',phone:'',education:'',skills:'',about:''},apps:{},proofs:{},sent:{},seen:{},queue:[],day:{},limit:5};
try{const d=JSON.parse(localStorage.getItem('applymate'));if(d)S={...S,...d}}catch(e){}
const save=()=>{try{localStorage.setItem('applymate',JSON.stringify(S))}catch(e){}window.dispatchEvent(new Event('applymate-saved'))};
const $=s=>document.querySelector(s),view=$('#view'),dlg=$('#dlg');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mine=()=>S.profile.skills.toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
const has=s=>mine().includes(s.toLowerCase())||!!S.proofs[s];
const score=j=>Math.round(100*j.skills.filter(has).length/(j.skills.length||1));
const STAGES=['Saved','Applied','Interview','Offer','Rejected'];
let q='',place='Bangladesh';

const safe=j=>({...j,title:esc(j.title),co:esc(j.co),place:esc(j.place),type:esc(j.type),url:/^https?:/i.test(j.url)?esc(j.url):'',skills:j.skills.map(esc)});
async function find(){
note='Searching…';if($('#today'))$('#today').innerHTML='';list();
try{
const r=await fetch('/api/jobs?'+new URLSearchParams({q,loc:place,skills:S.profile.skills}));
if(!r.ok)throw 0;
const d=await r.json();JOBS=d.jobs.map(safe);
note=`${JOBS.length} jobs found.${d.failed.length?' Could not reach: '+d.failed.join(', ')+'.':''}`;
}catch(e){note='Search failed. Check that server.py is running, then try again.'}
if($('#list'))list();
}
async function addPost(){
const v=id=>$('#'+id).value.trim(),msg=$('#warn');
const body={title:v('ptitle'),company:v('pco'),place:v('pplace'),text:v('post'),contact:v('pcontact'),url:v('link')};
msg.textContent='Sharing…';
try{
const r=await fetch('/api/posts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const d=await r.json();
if(!r.ok){msg.textContent=d.error||'Could not share this post.';return}
msg.textContent='Shared. Everyone can now see it.';
['ptitle','pco','pplace','post','pcontact','link'].forEach(id=>$('#'+id).value='');loadShared();
}catch(e){msg.textContent='Could not reach the server. Try again.'}
}
async function loadShared(){
try{const d=await(await fetch('/api/posts')).json();
COMM=(d.posts||[]).map(r=>safe({id:'p'+r.id.slice(0,12),rid:r.id,title:r.title,co:r.company||'Shared post',place:r.place||'',type:'Shared by a user',url:r.url||'',text:r.text,skills:[...new Set([...Object.keys(TASKS),...mine()])].filter(s=>r.text.toLowerCase().includes(s.toLowerCase()))}));
}catch(e){COMM=[]}
const el=$('#shared');if(el)el.innerHTML=COMM.length?`<h2>Shared by users</h2><div class="list">${COMM.map(j=>jobCard(j)).join('')}</div>`:'';
}
async function reportPost(rid){
try{const r=await fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:rid})});
if(r.ok){JOBS=JOBS.filter(j=>j.rid!==rid);COMM=COMM.filter(j=>j.rid!==rid);note='Thanks. The post was reported.';if($('#list'))list();loadShared()}
}catch(e){}
}
function list(){
$('#note').textContent=note;
$('#list').innerHTML=JOBS.map(j=>jobCard(j)).join('');
$('#list').hidden=!JOBS.length;
}
const sel=(k,l,o)=>`<label>${l}<select name="${k}">${o.map(([v,t])=>`<option value="${v}" ${(S.profile[k]||o[0][0])===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
function render(){
const page=['queue','tracker','profile','how','privacy'].includes(location.hash.slice(1))?location.hash.slice(1):'jobs';
document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
if(page==='jobs'){
view.innerHTML=`<section class="hero"><h1>Find jobs you can actually apply for</h1><p>Matched to your skills, checked against the rules, and screened for scam warning signs.</p><div class="search"><input id="q" aria-label="Job title or skill" placeholder="Job title or skill, for example accountant" value="${esc(q)}"><input id="place" aria-label="Location" placeholder="City or country" value="${esc(place)}"><button class="go" data-find>Search</button></div><div class="row" style="margin-top:10px"><button data-today>Build my Today’s 5</button></div><p id="slinks" class="mute" style="margin:10px 0 0"></p></section><p id="note" role="status" class="mute"></p><div id="today"></div><details class="panel"><summary>Turn a circular into an application plan</summary><label>Sample or your own<select id="sample"><option value="">Choose a sample circular (made up)</option>${SAMPLES.map((s,i)=>`<option value="${i}">${s.name}</option>`).join('')}</select></label><label>Circular text<textarea id="ctext" rows="6"></textarea></label><label>Job title (optional)<input id="ctitle"></label><label>Cut-off date for age (empty means today)<input type="date" id="cutoff"></label><button class="go" data-ready>Make me apply-ready</button><div id="cres" role="status"></div></details><details class="panel"><summary>Share a job with everyone</summary><p class="mute">Found a job on Facebook, LinkedIn or a notice board? Share it here. Everyone can see it for 30 days. Posts that ask for money are not accepted.</p><label>Job title<input id="ptitle" maxlength="120"></label><label>Company<input id="pco" maxlength="80"></label><label>Location<input id="pplace" maxlength="80" placeholder="Dhaka"></label><label>Details (rules, deadline, how to apply)<textarea id="post" rows="5"></textarea></label><label>Apply email or phone (optional)<input id="pcontact" maxlength="120"></label><label>Link to the original (optional)<input id="link"></label><p id="warn" role="alert"></p><button class="go" data-add>Share this job</button></details><section id="shared"></section><div id="list" class="list"></div>`;
list();loadShared();updateLinks();
}else if(page==='queue'){view.innerHTML=queueHTML();
}else if(page==='how'){view.innerHTML=howHTML();
}else if(page==='privacy'){view.innerHTML=privacyHTML();
}else if(page==='tracker'){
view.innerHTML=`<div class="board">${STAGES.map(st=>{const c=Object.values(S.seen).filter(j=>S.apps[j.id]===st);return`<section><h3>${st} (${c.length})</h3>${c.map(j=>`<div class="item"><b>${j.title}</b><div class="mute">${j.co}${j.deadline?' · due '+j.deadline+daysLeft(j.deadline):''}</div><select data-move="${j.id}" aria-label="Stage">${STAGES.map(s=>`<option ${s===st?'selected':''}>${s}</option>`).join('')}<option value="">Remove</option></select>${st==='Saved'?`<button data-apply="${j.id}">Apply</button>`:''}</div>`).join('')}</section>`}).join('')}</div><h3>Which proofs get interviews</h3><ul>${stats()}</ul>`;
}else{
const f=(k,l,h='')=>`<label>${l}<input name="${k}" value="${esc(S.profile[k]||'')}" placeholder="${h}"></label>`;
view.innerHTML=`<h2>Your profile</h2><label>Upload your CV (PDF, DOCX or TXT)<input type="file" id="cv" accept=".pdf,.docx,.txt"></label><p id="cvmsg" role="status"></p><p><a href="/extension.zip" download style="color:var(--blue)">Download the autofill extension</a></p>${f('name','Full name')}${f('email','Email')}${f('phone','Phone')}${f('city','City')}${f('address','Address')}${f('linkedin','LinkedIn link')}${f('github','GitHub or portfolio link')}${f('education','Education','BSc in CSE, your university')}${f('skills','Skills, separated by commas','Python, SQL, Git')}<h3>Eligibility details</h3><p class="mute">These stay in your browser and are used only to check circulars.</p><label>Date of birth<input type="date" name="dob" value="${esc(S.profile.dob||'')}"></label><label>CGPA or GPA<input name="cgpa" value="${esc(S.profile.cgpa||'')}" placeholder="3.40"></label>${sel('scale','CGPA scale',[['4','Out of 4'],['5','Out of 5']])}<label>Years of work experience<input name="exp" value="${esc(S.profile.exp||'')}" placeholder="0"></label>${sel('gender','Gender',[['','Prefer not to say'],['female','Female'],['male','Male']])}${sel('third','Third division or class in any exam?',[['','Not answered'],['no','No'],['yes','Yes']])}${sel('quota','Quota age relaxation',[['no','No or not sure'],['yes','Yes, I may qualify']])}<label>About you<textarea name="about" rows="4">${esc(S.profile.about)}</textarea></label><p class="mute" id="saved">Changes save as you type.</p>`;
}}
function apply(id){
const j=J(id),p=S.profile,proven=j.skills.filter(s=>S.proofs[s]);
const letter=`Dear ${j.co} team,\n\nI am applying for the ${j.title} position. ${p.education?'My background is '+p.education+'. ':''}${proven.length?'I have attached short task answers for '+proven.join(', ')+'. ':''}${p.about}\n\nThank you for your time.\n${p.name}`;
dlg.innerHTML=`<h2>${j.title} at ${j.co}</h2><h3>1. Prove it</h3><p>Pass at least one task to apply. Proofs are reused for other jobs.</p><div class="row">${j.skills.filter(s=>TASKS[s]).map(s=>`<button data-prove="${s}" data-job="${id}">${S.proofs[s]?'✓ '+s:'Prove '+s}</button>`).join('')}</div>${proven.map(card).join('')}<h3>2. Apply</h3>${j.url?`<p><a href="${j.url}" target="_blank" rel="noopener">Open the original posting and apply there</a></p>`:''}<label>Full name<input value="${esc(p.name)}"></label><label>Email<input value="${esc(p.email)}"></label><label>Phone<input value="${esc(p.phone)}"></label><label>Cover letter<textarea rows="7">${esc(letter)}</textarea></label><p class="mute">Applymate does not send applications. Copy your details to the source site, then mark it here.</p><div class="row"><button class="go" data-submit="${id}" ${proven.length||!j.skills.some(s=>TASKS[s])?'':'disabled'}>Mark as applied</button><button data-close>Close</button></div>`;
if(!dlg.open)dlg.showModal();
}
const card=s=>`<div class="item"><b>${s} proof</b><pre>${esc(S.proofs[s].answer)}</pre><div class="mute">Why it works: ${esc(S.proofs[s].why)}</div></div>`;
function task(skill,id){
const t=TASKS[skill],old=S.proofs[skill]||{answer:'',why:''};
dlg.innerHTML=`<h2>${skill} task</h2><p>For the ${J(id).title} role at ${J(id).co}:</p><p><b>${t.q}</b></p><label>Your answer<textarea id="ans" rows="5">${esc(old.answer)}</textarea></label><label>Interview question: why does your answer work? (at least 12 words)<textarea id="why" rows="3">${esc(old.why)}</textarea></label><p id="msg" role="status"></p><div class="row"><button class="go" data-check="${skill}" data-job="${id}">Check my answer</button><button data-back="${id}">Back</button></div>`;
}
function check(skill,id){
const t=TASKS[skill],answer=$('#ans').value.trim(),why=$('#why').value.trim();
if(!t.need.every(r=>r.test(answer)))return $('#msg').textContent='Not yet. Hint: '+t.hint;
if(why.split(/\s+/).length<12)return $('#msg').textContent='Your answer passes. Now explain it in at least 12 words.';
S.proofs[skill]={answer,why};save();apply(id);if(location.hash!=='#profile')render();
}
function stats(){
const n={};
for(const [id,list] of Object.entries(S.sent))for(const s of list){n[s]=n[s]||[0,0];n[s][0]++;if(['Interview','Offer'].includes(S.apps[id]))n[s][1]++}
return Object.entries(n).map(([s,[a,i]])=>`<li>${s}: attached to ${a}, led to interview or offer ${i}</li>`).join('')||'<li>No proofs sent yet.</li>';
}
const mark={pass:'✓',fail:'✗',unknown:'?'};
const resultHTML=r=>`<p><b>${r.verdict}</b></p><ul class="res">${r.rules.map(x=>`<li class="${x.status}">${mark[x.status]} <b>${x.label}</b>: ${esc(x.note)}</li>`).join('')}</ul><p class="mute">This is a guide from simple text rules. Read the original circular. It does not promise you can apply or will be selected.</p>`;
function showElig(id){
const j=J(id),r=checkEligibility(j.title+'. '+(j.text||''),S.profile,new Date());
dlg.innerHTML=`<h2>${j.title}</h2>${resultHTML(r)}<p class="mute">Only the first part of the description is available here, so some rules may be missing.</p>${j.url?`<p><a href="${j.url}" target="_blank" rel="noopener">Open the original posting</a></p>`:''}<button data-close>Close</button>`;
dlg.showModal();
}
function checkCircular(){
const text=$('#ctext').value.trim();if(!text){$('#cres').textContent='Paste or choose a circular first.';return}
$('#cres').innerHTML=resultHTML(checkEligibility(text,S.profile,$('#cutoff').value?new Date($('#cutoff').value):new Date()));
}
document.addEventListener('click',e=>{const d=e.target.dataset;
if(d.save){keep(d.save);S.apps[d.save]='Saved';save();list()}
if(d.apply)apply(d.apply);
if(d.prove)task(d.prove,d.job);
if(d.check)check(d.check,d.job);
if(d.back)apply(d.back);
if(d.submit){markApplied(d.submit);S.sent[d.submit]=J(d.submit).skills.filter(s=>S.proofs[s]);save();dlg.close();render()}
if('close'in d)dlg.close();
if('find'in d)find();
if(d.elig)showReady(d.elig);
if(d.report)reportPost(d.report);
if(d.qadd){queueAdd(d.qadd);e.target.textContent='In queue ✓';e.target.disabled=true}
if('qall'in d){todayIds.forEach(queueAdd);e.target.textContent='Added to queue ✓';e.target.disabled=true}
if(d.qrm){S.queue=S.queue.filter(x=>x!==d.qrm);save();render()}
if(d.qdone){markApplied(d.qdone);render()}
if('today'in d)todays5();
if('savec'in d&&pending){S.seen[pending.id]=pending;S.apps[pending.id]='Saved';save();$('#cres').insertAdjacentHTML('beforeend','<p class="why">Saved to your tracker.</p>')}
if(d.mailed)markApplied(d.mailed);
if('ready'in d)readyFromForm();
if('add'in d)addPost();
});
document.addEventListener('input',e=>{const t=e.target;
if(t.id==='limit'){S.limit=Math.max(1,Math.min(30,+t.value||5));save()}
if(t.id==='q')q=t.value;
if(t.id==='place')place=t.value;
if(t.id==='q'||t.id==='place')updateLinks();
if(t.name){S.profile[t.name]=t.value;save()}
});
document.addEventListener('change',async e=>{const t=e.target;
if(t.id==='sample')$('#ctext').value=SAMPLES[t.value]?SAMPLES[t.value].text:'';
if(t.hasAttribute&&t.hasAttribute('data-qok')){const b=t.closest('.item').querySelector('[data-qdone]');if(b)b.disabled=!t.checked}
if(t.name){S.profile[t.name]=t.value;save()}
if(t.id==='cv'&&t.files[0]){
try{const found=parseCV(await cvText(t.files[0]),Object.keys(TASKS));
if(!Object.keys(found).length)throw 0;
Object.assign(S.profile,found);S.cv=found;save();render();$('#cvmsg').textContent='Details added. Please check each one.';
}catch(err){$('#cvmsg').textContent='Could not read this CV. Type your details below.'}
}
if(t.dataset.move){if(t.value)S.apps[t.dataset.move]=t.value;else{delete S.apps[t.dataset.move];delete S.sent[t.dataset.move]}save();render()}
});
addEventListener('hashchange',render);render();
