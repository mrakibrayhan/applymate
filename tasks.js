// One task per skill. An answer passes when it matches every pattern in "need".
const T=(q,need,hint)=>({q,need,hint});
const TASKS={
HTML:T('Write an input for an email address with a label.',[/<label/i,/type=.?email/i],'use <label> and type="email".'),
CSS:T('Write a rule that centres the items inside .box both ways.',[/\.box/,/(flex|grid)/,/center/],'use flex or grid with centring.'),
JavaScript:T('Write code that keeps only the even numbers of an array nums.',[/filter/,/%\s*2/],'use filter and the % operator.'),
React:T('Write a component with a button that counts clicks.',[/useState/,/onClick/i],'you need state and a click handler.'),
Git:T('Give the commands to make a branch "fix", commit and push it.',[/(checkout -b|switch -c)\s+fix/,/commit/,/push/],'create the branch, commit, then push.'),
Python:T('Write a function that returns the largest number in a list.',[/def\s+\w+/,/return/],'define a function and return a value.'),
SQL:T('From students(name, marks), list names with marks over 80, highest first.',[/select\s+name/i,/from\s+students/i,/where\s+marks\s*>\s*80/i,/order\s+by\s+marks\s+desc/i],'you need SELECT, WHERE and ORDER BY.'),
APIs:T('Which HTTP method and status code fit creating a new user?',[/post/i,/201/],'think of "Created".'),
Docker:T('Give the commands to build an image "app" and run it.',[/docker\s+build[^\n]*app/,/docker\s+run[^\n]*app/],'docker build with a tag, then docker run.'),
Excel:T('Write a formula that averages B2 to B20.',[/=\s*average\(\s*b2\s*:\s*b20\s*\)/i],'start with = and use a range.'),
Statistics:T('Give the median of 3, 9, 4, 100, 5.',[/^\D*5\D*$/],'sort the numbers first.'),
Figma:T('Which two Figma features keep buttons consistent and resizing well?',[/component/i,/auto.?layout/i],'think of reuse and automatic spacing.'),
Research:T('Write one open question to ask a user about finding jobs.',[/\b(how|what|why|tell me|describe)\b/i,/\?/],'avoid yes or no questions.'),
Prototyping:T('Name the two stages you would test a new screen in, roughest first.',[/(sketch|paper|wireframe|low.?fi)/i,/(prototype|click|high.?fi|mockup)/i],'start on paper, then make it clickable.'),
Java:T('Write a method that returns the sum of an int array.',[/int\s+\w+\s*\(/,/for/,/return/],'loop over the array and return.'),
Algorithms:T('What is the time complexity of binary search, and what must the input be?',[/log/i,/sorted/i],'it halves the range each step.'),
'Node.js':T('Write a minimal server that replies "ok".',[/createServer|express/,/listen/],'create a server and listen on a port.')
};
