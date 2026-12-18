"""Applymate server: fetches live jobs, matches them to skills, serves the app. Python 3.9+, no packages."""
import base64, hashlib, html, json, os, re, time, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

JOOBLE_KEY = os.getenv("JOOBLE_KEY", "")
JOOBLE_HOST = os.getenv("JOOBLE_HOST", "bd.jooble.org")
# Company career pages: add the short name from their Greenhouse or Lever job page URL.
GREENHOUSE = [s for s in os.getenv("GREENHOUSE", "").split(",") if s]
LEVER = [s for s in os.getenv("LEVER", "").split(",") if s]
VOCAB = "HTML,CSS,JavaScript,React,Git,Python,SQL,APIs,Docker,Excel,Statistics,Figma,Research,Prototyping,Java,Algorithms,Node.js".split(",")
CAREERJET_KEY = os.getenv("CAREERJET_KEY", "")
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")
RATE, POSTS = {}, [0, []]
NAMES = {"wppproduction": "WPP Production", "geniussportssn": "Genius Sports", "speechify": "Speechify",
         "applytopopulate": "Populate", "fieldnation": "Field Nation", "welocalize": "Welocalize"}
CACHE = {}

def get(url, hours, body=None, headers=None, cache_as=None):
    """Cached JSON request, so the sources are not hit on every search."""
    key = hashlib.sha1(((cache_as or url) + json.dumps(body)).encode()).hexdigest()
    if key in CACHE and time.time() - CACHE[key][0] < hours * 3600:
        return CACHE[key][1]
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
          headers={"User-Agent": "Applymate/1.0", "Content-Type": "application/json", **(headers or {})})
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.load(r)
    CACHE[key] = (time.time(), data)
    return data

def clean(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(str(s or "")))).strip()

def job(source, title, co, place, url, text):
    return dict(id=hashlib.sha1(str(url).encode()).hexdigest()[:12], source=source, title=clean(title),
                co=clean(co), place=clean(place), url=url or "", text=clean(text), type=source)

def allowed(ip, kind, limit, secs=3600):
    """Simple per-visitor limit so one person cannot flood the site."""
    now = time.time(); hits = [t for t in RATE.get((ip, kind), []) if now - t < secs]
    if len(hits) >= limit: RATE[(ip, kind)] = hits; return False
    RATE[(ip, kind)] = hits + [now]; return True

def sb(method, path, body=None):
    h = {"apikey": SUPABASE_KEY, "Content-Type": "application/json", "User-Agent": "Applymate/1.0"}
    if SUPABASE_KEY.startswith("ey"): h["Authorization"] = "Bearer " + SUPABASE_KEY
    if method == "POST": h["Prefer"] = "return=representation"
    req = urllib.request.Request(SUPABASE_URL + "/rest/v1/" + path, method=method, headers=h,
                                 data=None if body is None else json.dumps(body).encode())
    with urllib.request.urlopen(req, timeout=15) as r:
        raw = r.read()
    return json.loads(raw) if raw else None

def posts_list():
    """Shared posts from the last 30 days that nobody has hidden. Cached for one minute."""
    if not (SUPABASE_URL and SUPABASE_KEY): return []
    if time.time() - POSTS[0] < 60: return POSTS[1]
    since = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() - 30 * 86400))
    POSTS[1] = sb("GET", "posts?select=id,created_at,title,company,place,text,url&hidden=eq.false&created_at=gte." + since + "&order=created_at.desc&limit=100")
    POSTS[0] = time.time()
    return POSTS[1]

REJECT = [("asks for a fee or deposit", r"(registration|application|processing|security|training|joining)\s+(fee|deposit|charge|money)|pay\s+(tk|taka|bdt|৳)|রেজিস্ট্রেশন ফি|আবেদন ফি|জামানত"),
          ("asks for money by mobile banking", r"b-?kash|\bnagad\b|send money|বিকাশ|নগদ|টাকা পাঠা"),
          ("promises easy daily income", r"(earn|income)[^.\n]{0,30}(per|a|every)\s?day|daily (income|payment)|দৈনিক আয়|ঘরে বসে আয়")]

def scam_reason(text):
    for line in re.split(r"\n|(?<=[.!?।])\s+", text):
        if re.search(r"\b(no|never|without)\b[^.]{0,40}\b(fee|deposit|charge|money)", line, re.I): continue
        for why, rule in REJECT:
            if re.search(rule, line, re.I): return why
    return ""

def clip(v, n): return re.sub(r"\s+", " ", str(v or "")).strip()[:n]

def new_post(ip, b):
    title, text = clip(b.get("title"), 120), str(b.get("text") or "").strip()[:4000]
    if len(title) < 4 or len(text) < 30: return {"error": "Add a job title and at least a few lines of details."}, 400
    company, place, contact, url = clip(b.get("company"), 80), clip(b.get("place"), 80), clip(b.get("contact"), 120), clip(b.get("url"), 300)
    if url and not re.match(r"https?://", url): url = ""
    why = scam_reason(title + "\n" + text + "\n" + contact)
    if why: return {"error": f"This post can't be shared because it {why}. Shared posts can't ask applicants for money."}, 400
    if not allowed(ip, "post", 5): return {"error": "Too many posts from your connection. Try again in an hour."}, 429
    sb("POST", "posts", {"title": title, "company": company, "place": place, "url": url, "text": text + ("\nContact: " + contact if contact else "")})
    POSTS[0] = 0
    return {"ok": True}, 200

def report_post(ip, b):
    pid = str(b.get("id") or "")
    if not re.fullmatch(r"[0-9a-f\-]{36}", pid): return {"error": "Unknown post."}, 400
    if not allowed(ip, "report", 20): return {"error": "Too many reports. Try later."}, 429
    rows = sb("GET", "posts?select=reports&id=eq." + pid)
    if not rows: return {"error": "Unknown post."}, 404
    n = (rows[0].get("reports") or 0) + 1
    sb("PATCH", "posts?id=eq." + pid, {"reports": n, "hidden": n >= 3})  # three reports hide a post
    POSTS[0] = 0
    return {"ok": True}, 200

def community(q, loc):
    out = []
    for r in posts_list():
        j = job("Community", r["title"], r.get("company") or "Shared post", r.get("place") or "", r.get("url") or "", r["text"])
        j["id"], j["rid"], j["type"] = "p" + r["id"][:12], r["id"], "Shared by a user"
        out.append(j)
    return out

def jooble(q, loc):
    d = get(f"https://{JOOBLE_HOST}/api/{JOOBLE_KEY}", 24, {"keywords": q, "location": loc or "Bangladesh"})
    return [job("Jooble", j.get("title"), j.get("company"), j.get("location"), j.get("link"), j.get("snippet")) for j in d.get("jobs", [])]

def careerjet(q, loc, client):
    """Bangladesh listings. Careerjet requires the visitor's IP, browser and page address."""
    ip, agent, referer = client
    def ask(place):
        params = {"locale_code": "en_BD", "keywords": q, "page_size": 50, "fragment_size": 400}
        if place: params["location"] = place  # no location means the whole country
        base = "https://search.api.careerjet.net/v4/query?" + urllib.parse.urlencode(params)
        auth = "Basic " + base64.b64encode((CAREERJET_KEY + ":").encode()).decode()
        return get(base + "&" + urllib.parse.urlencode({"user_ip": ip, "user_agent": agent}), 6,
                   headers={"Authorization": auth, "Referer": referer}, cache_as=base)
    place = None if not loc or BD.search(loc) and loc.strip().lower() in ("bangladesh", "বাংলাদেশ") else loc
    d = ask(place)
    if d.get("type") == "LOCATIONS" and d.get("locations"):  # several places matched: use the first
        d = ask(d["locations"][0])
    return [job("Careerjet", j.get("title"), j.get("company"), j.get("locations") or "Bangladesh", j.get("url"), j.get("description")) for j in d.get("jobs", [])]

def jobicy(q, loc):
    d = get("https://jobicy.com/api/v2/remote-jobs?count=50", 6)
    return [job("Jobicy", j.get("jobTitle"), j.get("companyName"), "Remote, " + str(j.get("jobGeo", "")), j.get("url"), j.get("jobDescription")) for j in d.get("jobs", [])]

def remoteok(q, loc):
    d = get("https://remoteok.com/api", 6)
    return [job("Remote OK", j.get("position"), j.get("company"), "Remote, " + str(j.get("location", "")), j.get("url"),
                str(j.get("description", "")) + " " + " ".join(j.get("tags", []))) for j in d if j.get("position")]

def greenhouse(slug):
    d = get(f"https://boards-api.greenhouse.io/v1/boards/{urllib.parse.quote(slug)}/jobs?content=true", 6)
    return [job("Company page", j.get("title"), j.get("company_name") or NAMES.get(slug, slug), (j.get("location") or {}).get("name"), j.get("absolute_url"), j.get("content")) for j in d.get("jobs", [])]

def lever(slug):
    d = get(f"https://api.lever.co/v0/postings/{urllib.parse.quote(slug)}?mode=json", 6)
    return [job("Company page", j.get("text"), NAMES.get(slug, slug), (j.get("categories") or {}).get("location"), j.get("hostedUrl"), j.get("descriptionPlain")) for j in d]

def has(word, text):
    return re.search(r"(?<![\w.])" + re.escape(word) + r"(?![\w+#])", text, re.I) is not None

BD = re.compile(r"bangladesh|dhaka|chattogram|chittagong|sylhet|rajshahi|khulna|barishal|rangpur|mymensingh|gazipur|narayanganj|cumilla|বাংলাদেশ|ঢাকা", re.I)

def fits(j, loc):
    """True if someone in the asked place (Bangladesh by default) can take this job."""
    place = j["place"].lower()
    local_search = not loc or BD.search(loc)
    if local_search and (j["source"] in ("Jooble", "Careerjet", "Community") or BD.search(place)):
        return True  # Jooble is queried on its Bangladesh site with this location
    if loc and loc.lower() in place:
        return True
    # remote jobs only if explicitly open to the world or Asia, never just because they are remote
    return bool(local_search and "remote" in place and re.search(r"worldwide|global|\basia\b|apac|^remote, anywhere$", place))

def search(q, loc, skills, client=("", "", "")):
    query = q or (skills[0] if skills else "")
    tasks = [(n, lambda f=f: f(query, loc)) for n, f in (("Jobicy", jobicy), ("Remote OK", remoteok))]
    if not CAREERJET_KEY: failed_early = ["Careerjet (key missing in Render)"]
    else: failed_early = []
    tasks.append(("Community", lambda: community(query, loc)))
    if CAREERJET_KEY: tasks.append(("Careerjet", lambda: careerjet(query, loc, client)))
    if JOOBLE_KEY: tasks.append(("Jooble", lambda: jooble(query, loc)))
    tasks += [(s, lambda s=s: greenhouse(s)) for s in GREENHOUSE] + [(s, lambda s=s: lever(s)) for s in LEVER]
    jobs, failed, seen = [], list(failed_early), set()
    for name, run in tasks:
        try: found = run()
        except Exception as e:
            print(name, "failed:", type(e).__name__, getattr(e, "code", ""), flush=True); failed.append(name); continue
        for j in found:
            full = j["title"] + " " + j.pop("text")
            j["text"] = full[:1500]
            key = (j["title"].lower(), j["co"].lower())
            # drop jobs that are not open to the asked place
            if key in seen or not fits(j, loc): continue
            j["skills"] = [w for w in dict.fromkeys(VOCAB + skills) if has(w, full) and (w in VOCAB or w.lower() not in [v.lower() for v in VOCAB])]
            mine = sum(w.lower() in [s.lower() for s in skills] for w in j["skills"])
            wanted = has(q, full) if q else (mine > 0 or not skills)
            if wanted:
                seen.add(key); jobs.append((mine, mine / max(len(j["skills"]), 1), j))
    jobs.sort(key=lambda x: x[:2], reverse=True)
    return {"jobs": [x[2] for x in jobs[:100]], "failed": failed}

FILES = {"/": "index.html", "/index.html": "index.html", "/style.css": "style.css", "/app.js": "app.js", "/tasks.js": "tasks.js", "/cv.js": "cv.js", "/scam.js": "scam.js", "/eligibility.js": "eligibility.js", "/flow.js": "flow.js", "/extension.zip": "extension.zip"}
TYPES = {"html": "text/html", "css": "text/css", "js": "text/javascript", "zip": "application/zip"}
ROOT = os.path.dirname(os.path.abspath(__file__))

class Handler(BaseHTTPRequestHandler):
    def send(self, body, kind, code=200):
        self.send_response(code); self.send_header("Content-Type", kind + "; charset=utf-8"); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        url = urllib.parse.urlparse(self.path); p = dict(urllib.parse.parse_qsl(url.query))
        if url.path == "/api/jobs":
            skills = [s.strip() for s in p.get("skills", "")[:300].split(",") if s.strip()][:20]
            client = (self.headers.get("X-Forwarded-For", self.client_address[0]).split(",")[0].strip(),
                      self.headers.get("User-Agent", ""), self.headers.get("Referer", ""))
            found = search(p.get("q", "")[:80].strip(), p.get("loc", "")[:60].strip(), skills, client)
            return self.send(json.dumps(found).encode(), "application/json")
        if url.path == "/api/posts":
            try: posts = posts_list()[:10]
            except Exception as e: print("posts failed:", type(e).__name__, flush=True); posts = []
            return self.send(json.dumps({"posts": posts}).encode(), "application/json")
        name = FILES.get(url.path)
        if not name: return self.send(b"Not found", "text/plain", 404)
        with open(os.path.join(ROOT, name), "rb") as f: self.send(f.read(), TYPES[name.split(".")[-1]])

def _post(self):
    path = urllib.parse.urlparse(self.path).path
    reply = lambda d, c: self.send(json.dumps(d).encode(), "application/json", c)
    if path not in ("/api/posts", "/api/report"): return reply({"error": "Not found"}, 404)
    if not (SUPABASE_URL and SUPABASE_KEY): return reply({"error": "Sharing is not set up yet."}, 503)
    try:
        n = int(self.headers.get("Content-Length") or 0)
        b = json.loads(self.rfile.read(n)) if 0 < n <= 20000 else None
    except Exception: b = None
    if not isinstance(b, dict): return reply({"error": "Bad request."}, 400)
    ip = self.headers.get("X-Forwarded-For", self.client_address[0]).split(",")[0].strip()
    try: d, c = (new_post if path == "/api/posts" else report_post)(ip, b)
    except Exception as e:
        print("post failed:", type(e).__name__, getattr(e, "code", ""), flush=True); d, c = {"error": "Could not save right now. Try again later."}, 502
    reply(d, c)
Handler.do_POST = _post

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    print(f"Open http://localhost:{port}")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
