// Decides where a page belongs. Every page gets a path: area > category > site.
// The three levels in the app are cuts through this tree at different depths.
// Runs on the title and address only. Nothing leaves the browser.

export const AREAS = [
  { id: "learn", name: "Learn", color: "blue", cats: [
    { id: "college", name: "College" }, { id: "practice", name: "Coding practice" }, { id: "ai", name: "AI & ML" },
    { id: "papers", name: "Research papers" }, { id: "courses", name: "Courses & tutorials" }] },
  { id: "build", name: "Build", color: "green", cats: [
    { id: "code", name: "Code & repos" }, { id: "docs", name: "Docs & answers" }, { id: "cloud", name: "Cloud & hosting" },
    { id: "design", name: "Design" }, { id: "security", name: "Security" }] },
  { id: "work", name: "Work", color: "cyan", cats: [
    { id: "chats", name: "AI chats" }, { id: "mail", name: "Mail & messages" }, { id: "files", name: "Files & notes" }, { id: "career", name: "Career" }] },
  { id: "relax", name: "Watch & play", color: "pink", cats: [
    { id: "video", name: "Videos" }, { id: "movies", name: "Movies & series" }, { id: "social", name: "Social" }, { id: "music", name: "Music" },
    { id: "games", name: "Games" }, { id: "news", name: "News & reading" }] },
  { id: "life", name: "Life", color: "yellow", cats: [
    { id: "shopping", name: "Shopping" }, { id: "money", name: "Money" }, { id: "travel", name: "Travel & maps" }, { id: "health", name: "Health & food" },
    { id: "accounts", name: "Accounts & tools" }] },
];
export const OTHER = "other";

// Site rules: [path, host pattern]. The first match wins.
const SITES = [
  ["learn/practice", /(^|\.)(leetcode\.(com|cn)|codeforces\.com|codechef\.com|atcoder\.jp|cses\.fi|spoj\.com|hackerrank\.com|hackerearth\.com|kattis\.com|neetcode\.io|usaco\.(org|guide)|topcoder\.com|adventofcode\.com|projecteuler\.net|cp-algorithms\.com|takeuforward\.org|codewars\.com)$/],
  ["learn/college", /(^|\.)(srmist\.edu\.in|thehelpers\.tech|netacad\.com|classroom\.google\.com|nptel\.ac\.in|swayam\.gov\.in|instructure\.com|moodle\.[\w.]+)$/],
  ["learn/papers", /(^|\.)(arxiv\.org|semanticscholar\.org|scholar\.google\.\w+|ieeexplore\.ieee\.org|ieee\.org|sciencedirect\.com|springer\.com|springeropen\.com|acm\.org|openreview\.net|ncbi\.nlm\.nih\.gov|nature\.com|researchgate\.net|paperswithcode\.com|aclanthology\.org|biorxiv\.org|overleaf\.com|connectedpapers\.com)$/],
  ["learn/ai", /(^|\.)(huggingface\.co|kaggle\.com|deeplearning\.ai|pytorch\.org|tensorflow\.org|scikit-learn\.org|karpathy\.\w+(\.io)?|jalammar\.github\.io|deepmind\.google|colab\.research\.google\.com|fast\.ai|distill\.pub|monai\.io|wandb\.ai|langchain\.com|ollama\.com|keras\.io)$/],
  ["learn/courses", /(^|\.)(coursera\.org|udemy\.com|edx\.org|khanacademy\.org|scrimba\.com|freecodecamp\.org|roadmap\.sh|brilliant\.org|datacamp\.com|geeksforgeeks\.org|w3schools\.com|cs\.usfca\.edu|visualgo\.net|codecademy\.com|skillshare\.com|pluralsight\.com)$/],
  ["build/code", /(^|\.)(github\.com|gitlab\.com|bitbucket\.org|gist\.github\.com|codepen\.io|codesandbox\.io|stackblitz\.com|replit\.com|npmjs\.com|pypi\.org|crates\.io|mvnrepository\.com|sourceforge\.net)$/],
  ["build/docs", /(^|\.)(stackoverflow\.com|stackexchange\.com|superuser\.com|serverfault\.com|askubuntu\.com|developer\.mozilla\.org|devdocs\.io|react\.dev|nodejs\.org|spring\.io|docs\.oracle\.com|docs\.python\.org|learn\.microsoft\.com|developer\.\w+\.com|developers\.google\.com|readthedocs\.io|rust-lang\.org|cppreference\.com|kubernetes\.io|tecadmin\.net|baeldung\.com|float\.exposed|regex101\.com|pterodactyl\.io|dev\.to)$/],
  ["build/cloud", /(^|\.)(aws\.amazon\.com|console\.cloud\.google\.com|cloud\.google\.com|portal\.azure\.com|azure\.com|vercel\.com|netlify\.com|supabase\.com|digitalocean\.com|cloudflare\.com|render\.com|railway\.app|fly\.io|oracle\.com|oraclecloud\.com|docker\.com|hostinger\.com|mongodb\.com|localhost)$/],
  ["build/design", /(^|\.)(figma\.com|dribbble\.com|behance\.net|canva\.com|coolors\.co|fonts\.google\.com|unsplash\.com|mobbin\.com|awwwards\.com|excalidraw\.com|fontawesome\.com|lucide\.dev)$/],
  ["build/security", /(^|\.)(virustotal\.com|any\.run|cobalt\.io|hackthebox\.(com|eu)|tryhackme\.com|exploit-db\.com|owasp\.org|portswigger\.net|picoctf\.org|ctftime\.org|shodan\.io|rebane2001\.com|crackmes\.one)$/],
  ["work/mail", /(^|\.)(mail\.google\.com|outlook\.(com|live\.com|office\.com)|web\.whatsapp\.com|teams\.microsoft\.com|slack\.com|discord\.com|web\.telegram\.org|meet\.google\.com|zoom\.us|calendar\.google\.com|proton\.me)$/],
  ["work/career", /(^|\.)(linkedin\.com|internshala\.com|indeed\.com|naukri\.com|glassdoor\.\w+|wellfound\.com|unstop\.com|devfolio\.co|hack2skill\.com|devpost\.com|levels\.fyi|greenhouse\.io|lever\.co|myworkdayjobs\.com)$/],
  ["relax/movies", /(^|\.)(netflix\.com|primevideo\.com|hotstar\.com|disneyplus\.com|crunchyroll\.com|jiocinema\.com|sonyliv\.com|zee5\.com|imdb\.com|letterboxd\.com|myanimelist\.net)$/],
  ["relax/social", /(^|\.)(instagram\.com|facebook\.com|twitter\.com|x\.com|reddit\.com|threads\.(net|com)|snapchat\.com|tiktok\.com|pinterest\.\w+|quora\.com)$/],
  ["relax/music", /(^|\.)(spotify\.com|music\.youtube\.com|soundcloud\.com|music\.apple\.com|chosic\.com|jiosaavn\.com|gaana\.com|genius\.com)$/],
  ["relax/games", /(^|\.)(chess\.com|lichess\.org|store\.steampowered\.com|steampowered\.com|steamcommunity\.com|epicgames\.com|itch\.io|poki\.com|crazygames\.com|roblox\.com|patternmatch\.game|ign\.com)$/],
  ["relax/news", /(^|\.)(news\.ycombinator\.com|bbc\.(com|co\.uk)|theverge\.com|techcrunch\.com|thehindu\.com|indianexpress\.com|ndtv\.com|nytimes\.com|theguardian\.com|substack\.com|news\.google\.com|inshorts\.com|arstechnica\.com)$/],
  ["life/shopping", /(^|\.)(amazon\.\w+(\.\w+)?|flipkart\.com|myntra\.com|ajio\.com|ebay\.\w+|meesho\.com|croma\.com|dell\.com|viewsonic\.com|blinkit\.com|zeptonow\.com|nykaa\.com|ikea\.com|aliexpress\.com)$/],
  ["life/money", /(^|\.)(paypal\.com|onlinesbi\.\w+|hdfcbank\.com|icicibank\.com|axisbank\.com|zerodha\.com|groww\.in|razorpay\.com|splitwise\.com|coinbase\.com|binance\.com|incometax\.gov\.in)$/],
  ["life/travel", /(^|\.)(maps\.google\.\w+|makemytrip\.com|irctc\.co\.in|booking\.com|airbnb\.\w+|goibibo\.com|skyscanner\.\w+|uber\.com|olacabs\.com|tripadvisor\.\w+|cleartrip\.com|redbus\.in)$/],
  ["life/health", /(^|\.)(zomato\.com|swiggy\.com|apollo247\.com|practo\.com|1mg\.com|healthline\.com|webmd\.com|allrecipes\.com)$/],
  ["life/accounts", /(^|\.)(accounts\.google\.com|myaccount\.google\.com|account\.microsoft\.com|appleid\.apple\.com|tineye\.com|translate\.google\.\w+|speedtest\.net|ilovepdf\.com|delhivery\.com)$/],
];
// Sites that hold every kind of page: the title decides, else this fallback.
const MIXED = [
  ["work/chats", /(^|\.)(chatgpt\.com|chat\.openai\.com|claude\.ai|gemini\.google\.com|perplexity\.ai|copilot\.microsoft\.com|chat\.deepseek\.com|aistudio\.google\.com|grok\.com)$/],
  ["relax/video", /(^|\.)(youtube\.com|youtu\.be|vimeo\.com|twitch\.tv)$/],
  ["work/files", /(^|\.)(docs\.google\.com|drive\.google\.com|notion\.so|notion\.site|dropbox\.com|onedrive\.live\.com|sharepoint\.com|obsidian\.md|forms\.gle)$/],
  ["relax/news", /(^|\.)(medium\.com|hashnode\.dev|wikipedia\.org|blogspot\.com|wordpress\.com|\w+\.substack\.com)$/],
  [OTHER, /(^|\.)(google\.\w+(\.\w+)?|bing\.com|duckduckgo\.com|search\.brave\.com)$/],
];
const TOPICS = [
  ["learn/practice", /\b(leetcode|codeforces|codechef|dsa|data structures?|segment tree|fenwick|dynamic programming|binary search|two pointers|sliding window|competitive programming|icpc|time complexity|gcd|linked list|backtracking)\b/i],
  ["learn/papers", /\b(research papers?|arxiv|literature (review|survey)|proceedings|ieee|journal article|doi|survey of|citation|latex)\b/i],
  ["learn/ai", /\b(machine learning|deep learning|neural net\w*|neural|transformers?|llms?|gpt-?\d?|pytorch|tensorflow|retrieval.augmented|embeddings?|k-?means|regression|classifiers?|attention (head|mechanism|is all)|fine-?tun\w+|diffusion|nerf|gaussian splatting|cuda|monai|backprop\w*|gradient descent|reinforcement learning|decoder|segmentation model|nifti|brats)\b/i],
  ["learn/college", /\b(semester|syllabus|assignments?|exam|srm\w*|unit [1-6]|lecture notes|question papers?|electives?|course registration|academia|compiler design|operating systems?|dbms|computer networks?|cgpa)\b/i],
  ["work/career", /\b(internships?|resume|cv|careers?|placements?|job (search|description)|hiring|interview (questions|prep)|cover letter|off.campus)\b/i],
  ["build/security", /\b(ctf|reverse engineering|malware|exploit|pentest\w*|red team\w*|vulnerabilit\w+|xss|sql injection|forensics)\b/i],
  ["build/cloud", /\b(docker|podman|kubernetes|aws|ec2|gcp|google cloud|azure|vercel|supabase|terraform|ci\/cd|deploy\w*)\b/i],
  ["build/docs", /\b(spring ?boot|react|next\.?js|javascript|typescript|java|python|rust|c\+\+|golang|sql|postgres\w*|redis|kafka|rest api|graphql|git|linux|bash|css|html|node\.?js|system design|backend|frontend|django|fastapi|flask|documentation|docs)\b/i],
  ["build/design", /\b(ui design|ux|figma|typography|colou?r palette|wireframe|landing page)\b/i],
  ["learn/courses", /\b(tutorials?|full course|crash course|lectures?|lesson|bootcamp|roadmap|explained|for beginners|learn)\b/i],
  ["relax/movies", /\b(movie|trailer|season \d+|episode|watch online|anime)\b/i],
  ["relax/games", /\b(gameplay|walkthrough|minecraft|valorant|gta|steam|elden ring|speedrun|bloons|brawl stars|chess)\b/i],
  ["relax/music", /\b(lyrics|playlist|official (audio|video)|lofi|remix|album)\b/i],
  ["life/shopping", /\b(buy|price|₹|discount|deals?|cart|order (placed|summary)|monitor review|best laptops?)\b/i],
  ["life/health", /\b(recipe|workout|diet|symptoms|calories|sleep)\b/i],
  ["life/travel", /\b(flights?|hotels?|itinerary|train tickets?|visa)\b/i],
];

const NAMES = {
  "leetcode.com": "LeetCode", "codeforces.com": "Codeforces", "codechef.com": "CodeChef", "github.com": "GitHub", "gitlab.com": "GitLab", "youtube.com": "YouTube", "youtu.be": "YouTube",
  "chatgpt.com": "ChatGPT", "claude.ai": "Claude", "gemini.google.com": "Gemini", "stackoverflow.com": "Stack Overflow", "huggingface.co": "Hugging Face", "arxiv.org": "arXiv",
  "deeplearning.ai": "DeepLearning.AI", "mail.google.com": "Gmail", "docs.google.com": "Google Docs", "drive.google.com": "Google Drive", "web.whatsapp.com": "WhatsApp", "linkedin.com": "LinkedIn",
  "geeksforgeeks.org": "GeeksforGeeks", "srmist.edu.in": "SRM", "cses.fi": "CSES", "scikit-learn.org": "scikit-learn", "x.com": "X", "developer.mozilla.org": "MDN", "aws.amazon.com": "AWS",
  "nih.gov": "PubMed", "colab.research.google.com": "Colab", "ieeexplore.ieee.org": "IEEE Xplore", "sciencedirect.com": "ScienceDirect", "wikipedia.org": "Wikipedia",
};
const SECOND_LEVEL = /^(co|com|ac|edu|gov|org|net)\.[a-z]{2}$/;

export function hostOf(url) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u.hostname.toLowerCase().replace(/^www\d?\./, "") : "";
  } catch { return ""; }
}
// "news.bbc.co.uk" -> "bbc.co.uk"; known subdomains such as docs.google.com keep theirs.
export function siteKey(host) {
  if (NAMES[host]) return host;
  const parts = host.split(".");
  const n = SECOND_LEVEL.test(parts.slice(-2).join(".")) ? 3 : 2;
  const base = parts.slice(-n).join(".");
  if (/(^|\.)(google|microsoft|amazon|apple)\.com$/.test(host) && parts.length > n) return host;
  if (/\.(github\.io|vercel\.app|netlify\.app|pages\.dev)$/.test(host)) return host;
  return base;
}
export function siteName(host) {
  const key = siteKey(host);
  if (NAMES[key]) return NAMES[key];
  const first = key.split(".")[0];
  return first ? first[0].toUpperCase() + first.slice(1) : "Other";
}

const words = (title, url) => {
  let path = "";
  try { path = decodeURIComponent(new URL(url).pathname).replace(/[-_/+.]+/g, " "); } catch { /* keep the title */ }
  return { title: String(title || ""), path };
};

/** rules: { [siteKey]: "area/cat" } learned from the user's own moves. Returns [area, cat]. */
export function classify({ title, url }, rules = {}) {
  const host = hostOf(url);
  if (!host) return [OTHER, ""];
  const own = rules[siteKey(host)];
  if (own) return split(own);
  // An on-site result needs no guess, except for sites that hold everything.
  const fixed = SITES.find(([, re]) => re.test(host));
  if (fixed) return split(fixed[0]);
  const text = words(title, url);
  const topic = TOPICS.find(([, re]) => re.test(text.title)) || TOPICS.find(([, re]) => re.test(text.path));
  const mixed = MIXED.find(([, re]) => re.test(host));
  if (mixed) return split(topic ? topic[0] : mixed[0]);
  if (topic) return split(topic[0]);
  if (/\.(edu|ac)(\.\w+)?$/.test(host)) return ["learn", "college"];
  if (/^(docs|developer|developers|api)\./.test(host)) return ["build", "docs"];
  return [OTHER, ""];
}
const split = (path) => { const [a, c = ""] = path.split("/"); return [a, c]; };

/** Two addresses that open the same page share a key. */
export function sameKey(url) {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_\w+|fbclid|gclid|igsh|si|ref|ref_src|feature)$/.test(k)) u.searchParams.delete(k);
    if (!/^#[!/]/.test(u.hash)) u.hash = "";
    return u.origin.replace("://www.", "://") + u.pathname.replace(/\/$/, "") + u.search + u.hash;
  } catch { return url; }
}
