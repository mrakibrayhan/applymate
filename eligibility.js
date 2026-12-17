// "Am I eligible?": reads simple rules from circular text and compares them with the user's details.
// These are text patterns, not understanding. Anything it cannot read is reported as "?".
const SAMPLES = [
  { name: 'Sample: Bank trainee officer', text: 'Age: maximum 30 years as on the cut-off date.\nMinimum CGPA 3.00 out of 4.00 in graduation.\nNo third division or class in any examination.\nSend your CV and photo to careers@example.com with subject: Application for Trainee Officer.\nDeadline: 31 January 2027.' },
  { name: 'Sample: Accounts officer', text: 'Age limit 35 years.\nAt least 3 years of experience in accounting.\nMinimum CGPA 2.50 out of 5.00.\nCandidates with third class are not eligible.\nApply by email to hr@example.com. Last date: 15 February 2027. Attach certificates and experience certificate.' },
  { name: 'Sample: Female graphic designer', text: 'Female candidates only.\nAge up to 28 years.\nMinimum 2 years experience in design.\nPortfolio required.' },
  { name: 'Sample: Government assistant officer', text: 'Age: 30 years (32 years for quota candidates).\nMinimum CGPA 3.00 out of 5.00 in graduation.\nNo third division or class in any examination.\nLast date of application: 28 February 2027. Attach NID copy and passport-size photo.' },
  { name: 'Sample: Customer support (fresh graduates)', text: 'Fresh graduates may apply.\nAge up to 27 years.\nGood English and Bangla communication.' }
];
function completedYears(dob, on) {
  let a = on.getFullYear() - dob.getFullYear();
  if (on.getMonth() < dob.getMonth() || (on.getMonth() === dob.getMonth() && on.getDate() < dob.getDate())) a--;
  return a;
}
function checkEligibility(text, p, cutoff) {
  const t = String(text).replace(/\s*\n+\s*/g, '. ').replace(/\s+/g, ' ');
  const rules = [], add = (label, status, note) => rules.push({ label, status, note });
  const num = s => parseFloat(s);
  // Age
  let m = t.match(/\bage\b[^.]{0,50}?(\d{2})\s*(?:years|yrs)/i) || t.match(/(\d{2})\s*(?:years|yrs)\s*of age/i);
  if (m) {
    const q = t.match(/(\d{2})\s*(?:years|yrs)?\s*(?:for|in case of|in the case of)[^.)]{0,40}(?:quota|freedom fighter|disab|ethnic)/i);
    let max = num(m[1]), note = '';
    if (q && p.quota === 'yes') { max = num(q[1]); note = ' (quota limit used)'; }
    else if (q) note = ` (quota limit is ${q[1]})`;
    if (!p.dob) add('Age', 'unknown', `Limit is ${max}. Add your date of birth in Profile.`);
    else {
      const age = completedYears(new Date(p.dob), cutoff);
      add('Age', age <= max ? 'pass' : 'fail', `You are ${age} on ${cutoff.toISOString().slice(0, 10)}, limit is ${max}${note}. Check how the circular counts age.`);
    }
  }
  // CGPA
  m = t.match(/(?:cgpa|gpa|grade point)[^.]{0,50}?(\d(?:\.\d{1,2})?)/i);
  if (m) {
    const min = num(m[1]), s = t.match(/out of (4|5)\b|scale of (4|5)\b/i), cs = s ? num(s[1] || s[2]) : null;
    if (!p.cgpa) add('CGPA', 'unknown', `Minimum is ${min}. Add your CGPA in Profile.`);
    else {
      const us = num(p.scale) || 4, mine = cs && cs !== us ? num(p.cgpa) * cs / us : num(p.cgpa);
      add('CGPA', mine >= min ? 'pass' : 'fail', `Minimum ${min}${cs ? ' out of ' + cs : ''}, yours is ${mine.toFixed(2)}${cs && cs !== us ? ' after converting scales' : ''}.${cs ? '' : ' Scale not stated, so yours is used as is.'}`);
    }
  }
  // Experience
  m = !/no experience|fresh(er)?s?\b|fresh graduate/i.test(t) && (t.match(/(\d{1,2})\+?\s*years?[^.]{0,40}experience/i) || t.match(/experience[^.]{0,40}?(\d{1,2})\s*years?/i));
  if (m) {
    const min = num(m[1]);
    if (p.exp === undefined || p.exp === '') add('Experience', 'unknown', `Needs ${min} years. Add your experience in Profile.`);
    else add('Experience', num(p.exp) >= min ? 'pass' : 'fail', `Needs ${min} years, you have ${num(p.exp)}.`);
  }
  // Third division or class
  if (/(third|3rd)\s*(division|class)/i.test(t) && /\b(no|not|without)\b[^.]{0,40}(third|3rd)|(third|3rd)[^.]{0,40}\bnot\b/i.test(t)) {
    if (!p.third) add('Third division or class', 'unknown', 'Not allowed in any exam. Answer this in Profile.');
    else add('Third division or class', p.third === 'no' ? 'pass' : 'fail', p.third === 'no' ? 'None, as you told us.' : 'Not allowed, and you have one.');
  }
  // Gender
  m = t.match(/\b(female|male)\b[^.]{0,30}\bonly\b|\bonly\b[^.]{0,20}\b(female|male)\b|\((female|male)\)/i);
  if (m) {
    const need = (m[1] || m[2] || m[3]).toLowerCase();
    if (!p.gender) add('Gender', 'unknown', `Asks for ${need} candidates. Add your gender in Profile.`);
    else add('Gender', p.gender === need ? 'pass' : 'fail', `Asks for ${need} candidates.`);
  }
  const fail = rules.filter(r => r.status === 'fail').length, unk = rules.filter(r => r.status === 'unknown').length;
  let verdict;
  if (!rules.length) verdict = 'We could not read any rules. Please read the original circular.';
  else if (fail) verdict = `You do not meet ${fail} of the rules we could read.`;
  else if (unk) verdict = `No rule failed, but ${unk} could not be checked yet.`;
  else verdict = 'You meet all the rules we could read.';
  return { rules, verdict };
}
