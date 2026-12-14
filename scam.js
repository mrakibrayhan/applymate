// Safe Fill: rule-based warning signs (English and Bangla). No warnings does NOT mean a job is safe.
const SCAM_RULES = [
  ['Asks for a fee or deposit', /(registration|application|processing|security|training|joining)\s+(fee|deposit|charge|money)|pay\s+(tk|taka|bdt|৳)|রেজিস্ট্রেশন ফি|আবেদন ফি|জামানত/i],
  ['Mentions sending money by mobile banking', /b-?kash|\bnagad\b|send money|বিকাশ|নগদ|টাকা পাঠা/i],
  ['Asks for sensitive details', /\bNID\b|national id|passport (number|no)|bank (account|details)|\bOTP\b|\bPIN\b|জাতীয় পরিচয়পত্র/i],
  ['Uses a chat app for contact', /whats\s?app|telegram|\bimo\b|হোয়াটসঅ্যাপ|টেলিগ্রাম/i],
  ['Promises easy or daily income', /(earn|income)[^.\n]{0,30}(per|a|every)\s?day|daily (income|payment)|no (interview|experience)[^.\n]{0,30}(earn|salary|income)|দৈনিক আয়|ঘরে বসে আয়/i]
];
function scamCheck(text) {
  const lines = String(text).split(/\n|(?<=[.!?।])\s+/).map(l => l.trim()).filter(Boolean);
  return SCAM_RULES.map(([why, rule]) => {
    const line = lines.find(l => rule.test(l) && !/\b(no|never|without)\b[^.]{0,40}\b(fee|deposit|charge|money)/i.test(l));
    return line && { why, line: line.slice(0, 160) };
  }).filter(Boolean);
}
