/* ResumeMatch: all analysis runs locally in the browser. Nothing is sent anywhere. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);

  /* ---------- Data ---------- */
  // Common words that carry no skill information
  const STOP = new Set(('a about above after all also an and any are as at be because been but by can could do does for from had has have he her how i if in into is it its more most must no not of on or our out over should so some such than that the their them then there these they this to up us was we were what when which who will with within would you your ' +
    'work working team role job company experience years year strong ability skills skill including able across new use using etc looking join help build make like well good great need needs required preferred plus responsibilities requirements qualifications candidate position benefits salary apply').split(' '));

  // Known skills are detected as phrases, so "machine learning" stays together
  const SKILLS = ['javascript','typescript','python','java','c++','c#','go','rust','ruby','php','swift','kotlin','sql','nosql','html','css','react','angular','vue','node.js','express','django','flask','spring','next.js','tailwind','git','github','docker','kubernetes','aws','azure','gcp','linux','ci/cd','rest','graphql','api','mongodb','postgresql','mysql','redis','machine learning','deep learning','data analysis','data science','data visualization','tensorflow','pytorch','pandas','numpy','excel','tableau','power bi','statistics','agile','scrum','jira','figma','ui/ux','testing','unit testing','devops','microservices','cloud','security','seo','analytics','project management','product management','stakeholder management','communication','leadership','problem solving','collaboration','mentoring','presentation','budgeting','customer service','sales','marketing','research','documentation'];

  const ACTION_VERBS = ['led','built','designed','developed','launched','improved','reduced','increased','created','managed','delivered','automated','optimized','implemented'];

  /* ---------- Helpers ---------- */
  const normalize = (t) => t.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ');
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');

  // Whole-word test that also copes with symbols like C++, C#, Node.js
  function hasTerm(text, term) {
    return new RegExp('(^|[^a-z0-9+#])' + escapeRe(term) + '($|[^a-z0-9+#])').test(text);
  }

  /* ---------- 1. Extract keywords from the job description ---------- */
  function extractKeywords(job) {
    const text = normalize(job);
    const found = new Map(); // keyword -> weight (higher = more important)

    // Known skills first, weighted by how often they appear
    SKILLS.forEach((s) => {
      const n = (text.match(new RegExp('(^|[^a-z0-9+#])' + escapeRe(s) + '(?=$|[^a-z0-9+#])', 'g')) || []).length;
      if (n) found.set(s, 10 + n);
    });

    // Then frequent non-stopword terms the dictionary does not know about
    const freq = {};
    (text.match(/[a-z][a-z0-9+#.-]{2,}/g) || []).forEach((w) => {
      w = w.replace(/[.-]+$/, '');
      if (!STOP.has(w) && w.length > 3) freq[w] = (freq[w] || 0) + 1;
    });
    Object.entries(freq)
      .filter(([w, n]) => n >= 2 && ![...found.keys()].some((k) => k.includes(w)))
      .sort((a, b) => b[1] - a[1]).slice(0, 12)
      .forEach(([w, n]) => found.set(w, n));

    return [...found.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k]) => k);
  }

  /* ---------- 2 & 3. Score and split into matched / missing ---------- */
  function analyze(resume, job) {
    const keywords = extractKeywords(job);
    const r = normalize(resume);
    const matched = keywords.filter((k) => hasTerm(r, k));
    const missing = keywords.filter((k) => !matched.includes(k));
    const score = keywords.length ? Math.round((matched.length / keywords.length) * 100) : 0;
    return { keywords, matched, missing, score, resume: r };
  }

  /* ---------- 4. Five actionable suggestions ---------- */
  function suggestions(res) {
    const tips = [];
    const top = res.missing.slice(0, 5);
    if (top.length) tips.push(`Work these high-priority keywords into your bullets and skills section, only where they're true: ${top.join(', ')}.`);
    else tips.push('You cover every keyword found. Focus on showing depth: say how you used each skill, not just that you know it.');

    const nums = (res.resume.match(/\d+%?/g) || []).length;
    tips.push(nums < 5
      ? 'Add measurable results (e.g. "cut load time by 40%", "managed a team of 6"). Few numbers were found.'
      : 'Good use of numbers. Make sure your strongest metric appears in the first few lines.');

    const verbs = ACTION_VERBS.filter((v) => hasTerm(res.resume, v)).length;
    tips.push(verbs < 4
      ? 'Start bullets with strong action verbs such as ' + ACTION_VERBS.slice(0, 6).join(', ') + '.'
      : 'Your action verbs are strong. Vary them so no verb repeats more than twice.');

    const words = res.resume.split(' ').filter(Boolean).length;
    tips.push(words < 250 ? `Your resume is short (${words} words). Add detail on projects and impact.`
      : words > 900 ? `Your resume is long (${words} words). Trim to what is relevant to this role, ideally one or two pages.`
      : 'Length looks right. Keep it focused on what this job asks for.');

    tips.push(res.score < 60
      ? 'Mirror the job title and wording from the posting in your summary, then reorder bullets so the most relevant ones come first.'
      : 'Tailor your top summary line to this role by name, so recruiters and ATS filters see the fit immediately.');
    return tips;
  }

  /* ---------- Rendering ---------- */
  let lastReport = '';

  function fillChips(el, items, emptyMsg) {
    el.textContent = '';
    if (!items.length) { el.innerHTML = '<span class="empty"></span>'; el.firstChild.textContent = emptyMsg; return; }
    items.forEach((k, i) => {
      const s = document.createElement('span');
      s.className = 'chip'; s.textContent = k; s.style.animationDelay = i * 25 + 'ms';
      el.appendChild(s);
    });
  }

  function render(res) {
    const tips = suggestions(res);
    const verdict = res.score >= 75 ? 'Strong match' : res.score >= 50 ? 'Decent match, room to improve' : 'Weak match, needs tailoring';

    $('results').hidden = false;
    $('verdict').textContent = verdict;
    $('ring').dataset.level = res.score >= 75 ? 'high' : res.score >= 50 ? 'mid' : 'low';
    $('summary').textContent = `You matched ${res.matched.length} of ${res.keywords.length} keywords from the job description.`;
    $('matchedCount').textContent = `(${res.matched.length})`;
    $('missingCount').textContent = `(${res.missing.length})`;
    fillChips($('matched'), res.matched, 'No keywords matched yet.');
    fillChips($('missing'), res.missing, 'Nothing missing. Nice work.');
    $('tips').textContent = '';
    tips.forEach((t) => { const li = document.createElement('li'); li.textContent = t; $('tips').appendChild(li); });

    // Animate the ring and the number together
    const bar = $('bar'), circ = 326.7;
    bar.style.strokeDashoffset = circ;
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.strokeDashoffset = circ * (1 - res.score / 100); }));
    let n = 0;
    const timer = setInterval(() => {
      n = Math.min(n + Math.max(1, Math.round(res.score / 40)), res.score);
      $('scoreNum').textContent = n;
      if (n >= res.score) clearInterval(timer);
    }, 30);

    lastReport = [
      'ResumeMatch report', `Match score: ${res.score}% (${verdict})`, '',
      `Matched keywords (${res.matched.length}): ${res.matched.join(', ') || 'none'}`,
      `Missing keywords (${res.missing.length}): ${res.missing.join(', ') || 'none'}`, '',
      'Suggestions:', ...tips.map((t, i) => `${i + 1}. ${t}`),
    ].join('\n');
    $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Events ---------- */
  $('analyze').addEventListener('click', () => {
    const resume = $('resume').value.trim(), job = $('job').value.trim();
    const err = $('error');
    if (resume.length < 50 || job.length < 50) {
      err.textContent = 'Paste at least a few lines into both boxes: your resume and the job description.';
      err.hidden = false; return;
    }
    err.hidden = true;
    render(analyze(resume, job));
  });

  $('clear').addEventListener('click', () => {
    $('resume').value = ''; $('job').value = ''; $('results').hidden = true; $('error').hidden = true;
  });

  $('sample').addEventListener('click', () => {
    $('job').value = 'We are hiring a Frontend Developer. You will build responsive web apps with JavaScript, React and CSS, consume REST APIs, and write unit testing for components. Experience with Git, Agile teams and strong communication is required. Familiarity with TypeScript, Docker and AWS is a plus. You will collaborate with designers in Figma.';
    $('resume').value = 'Frontend developer with 2 years of experience building web apps in JavaScript and React. Created responsive layouts using HTML and CSS, integrated REST API endpoints, and managed code in Git. Improved page load time by 35% and led a team of 3 interns in an Agile workflow. Strong problem solving and communication skills.';
  });

  $('copy').addEventListener('click', async () => {
    const btn = $('copy');
    try {
      await navigator.clipboard.writeText(lastReport);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Copy failed. Select the text manually.';
    }
    setTimeout(() => (btn.textContent = 'Copy report'), 1800);
  });

  /* ---------- Live word counters ---------- */
  const countWords = (id, out) => {
    const n = $(id).value.trim().split(/\s+/).filter(Boolean).length;
    $(out).textContent = n + (n === 1 ? ' word' : ' words');
  };
  ['resume:resumeCount', 'job:jobCount'].forEach((p) => {
    const [a, b] = p.split(':');
    $(a).addEventListener('input', () => countWords(a, b));
  });
  ['sample', 'clear'].forEach((id) => $(id).addEventListener('click', () => {
    countWords('resume', 'resumeCount'); countWords('job', 'jobCount');
  }));

  /* ---------- PDF upload: text is read locally in the browser, never uploaded ---------- */
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const loadPdfJs = () => new Promise((ok, fail) => {
    if (window.pdfjsLib) return ok();
    const tag = document.createElement('script');
    tag.src = PDFJS + 'pdf.min.js';
    tag.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(); };
    tag.onerror = () => fail(new Error('Could not load the PDF reader. Check your internet connection.'));
    document.head.appendChild(tag);
  });

  async function readPdf(file) {
    await loadPdfJs();
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    let text = '';
    for (let p = 1; p <= pdf.numPages; p++) {
      const content = await (await pdf.getPage(p)).getTextContent();
      text += content.items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n';
    }
    return text.trim();
  }

  $('upload').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', async (e) => {
    const file = e.target.files[0], err = $('error'), btn = $('upload');
    if (!file) return;
    btn.textContent = 'Reading file…';
    try {
      const text = /\.pdf$/i.test(file.name) ? await readPdf(file) : await file.text();
      if (text.length < 50) throw new Error('No text found. Scanned or image-only PDFs can\'t be read. Paste your resume text instead.');
      $('resume').value = text;
      $('resume').dispatchEvent(new Event('input'));
      err.hidden = true;
    } catch (ex) {
      err.textContent = ex.message || 'Could not read that file. Try pasting the text instead.';
      err.hidden = false;
    }
    btn.textContent = '📎 Upload resume (PDF)';
    e.target.value = '';
  });

  /* ---------- Dark mode (remembers choice on this device only) ---------- */
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    $('themeIcon').textContent = t === 'dark' ? '☀️' : '🌙';
    try { localStorage.setItem('rm-theme', t); } catch { /* storage may be blocked */ }
  }
  let saved = null;
  try { saved = localStorage.getItem('rm-theme'); } catch { /* ignore */ }
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  $('themeToggle').addEventListener('click', () =>
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
})();
