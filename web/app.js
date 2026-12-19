/* AI agents: incidents, ten steps each. The engine (what is known, the check, the copy, sync) is core/; here is what is special:
   the steps of an incident, its recorded run, its code and tests, its questions, and the pages of techniques, terms and facts. */
const STEPS = D.steps.order;
const OWN = STEPS.filter((s) => D.steps[s].own);
const PROB = D.problems;
const W = () => X.problems;                                      // the words of the incidents in the language of the page
const name = (table, id) => X[table]?.[id]?.name ?? id;
const sname = (s) => txt(`step.${s}.name`);
const title = (pid) => W()[pid].title;
const num = (pid) => D.path.indexOf(pid) + 1;
const fmt = (value, unit) => `${new Intl.NumberFormat(U.lang, { maximumSignificantDigits: 3 }).format(value)} ${txt("units." + unit)}`;
const listOf = (items) => `<ul class="plain">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const TALK = ["why", "trade-off", "failure", "measure"];

/* ---------- what there is to know ---------- */
const SHARED = {
  details: (pid) => PROB[pid].details.map((d) => "detail-" + d),
  terms: (pid) => PROB[pid].terms.map((t) => "term-" + t),
  budget: () => ["how-budget"],
  technique: (pid) => ["how-technique", "t-" + PROB[pid].main],
  trace: () => ["how-trace"],
  where: () => ["how-where"],
  rule: () => [],
  code: () => [],
  eval: (pid) => ["metric-" + PROB[pid].eval.metric],
  talk: () => [],
};
// An address: detail-<id>, term-<id>, how-<step>, t-<technique>, metric-<id>, or <incident>-<step>.
const KINDS = { detail: "details", term: "terms", how: null, t: "techniques", metric: "metrics" };
function spot(id) {
  const own = id.match(new RegExp(`^(.+)-(${OWN.join("|")})$`));
  if (own && PROB[own[1]]) return { kind: "own", pid: own[1], step: own[2] };
  const cut = id.indexOf("-"), kind = id.slice(0, cut), n = id.slice(cut + 1);
  return kind in KINDS ? { kind, name: n } : null;
}
const Sec = {
  path: D.path,
  steps: () => STEPS,
  items: (pid, step) => [...SHARED[step](pid), ...(D.steps[step].own ? [`${pid}-${step}`] : [])],
  group: (id) => { const s = spot(id); return s?.kind === "own" ? s.pid : s?.kind ?? id; },
  face, question, home,
  summary: () => [`## ${txt("learn.met", { n: D.path.filter(passed).length, all: D.path.length })}`, D.path.filter((pid) => doneIn(pid).length).map((pid) => `- ${title(pid)}: ${passed(pid) ? txt("learn.passed") : txt("learn.steps", { n: doneIn(pid).length, all: STEPS.length })}`).join("\n")],
  redraw: () => route(),
};
redraw = () => route();

/* ---------- the parts of a step ---------- */
const plainBody = (table, id) => `<p>${say(X[table]?.[id]?.what ?? "")}</p>${X[table]?.[id]?.example ? `<p class="soft">${say(X[table][id].example)}</p>` : ""}`;
const techBody = (t) => `<p>${say(X.techniques?.[t]?.idea ?? "")}</p><p><b>${esc(txt("techniques.signs"))}</b> ${say(X.techniques?.[t]?.signs ?? "")}</p><p><b>${esc(txt("techniques.why"))}</b> ${say(X.techniques?.[t]?.why ?? "")}</p>`;
const codeBlock = (code) => `<pre class="code"><code>${esc(code)}</code></pre>`;
// The fix with one line left out: the picture of the code question.
const withGap = (pid) => {
  const lines = D.code[pid].fix.split("\n"), at = lines.indexOf(PROB[pid].code.gap), from = Math.max(0, at - 6), part = lines.slice(from, at + 3);
  const cut = Math.min(...part.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
  return codeBlock(part.map((l, i) => (from + i === at ? l.match(/^\s*/)[0] + "▢▢▢" : l).slice(cut)).join("\n"));
};
const testName = (pid, t) => W()[pid].tests?.[t] ?? t;

function ownBody(pid, step, live = false) {
  const P = PROB[pid], w = W()[pid], ask = (body) => (live ? asked(`${pid}-${step}`, `${pid}-${step}`, ownPick(pid, step), body) : body);
  if (step === "budget") return `<h3>${esc(txt("own.estimates"))}</h3>${listOf(P.estimates.map((e) => `${say(w.budget[e.id])} <b>≈ ${esc(fmt(e.answer, e.unit))}</b>`))}<p>${say(w.budget.why)}</p>`;
  if (step === "technique") return ask(`<p class="chip">${esc(name("techniques", P.main))}</p><p>${say(w.technique.why)}</p>`);
  if (step === "trace") return (live ? traceView(pid, O.turn) : traceShort(pid)) + ask(`<p><b>${esc(turnLabel(pid, P.trace.stop - 1))}</b></p><p>${say(w.trace.why)}</p>`);
  if (step === "where") return ask(`<p class="chip">${esc(name("layers", P.where.right))}</p><p class="soft">${say(X.layers?.[P.where.right]?.what ?? "")}</p><p>${say(w.where.why)}</p>`);
  if (step === "rule") return ask(`<ul class="plain rules">${P.rule.options.map((r) => `<li class="${r === P.rule.right ? "on" : "off"}">${r === P.rule.right ? "✓" : "✗"} ${say(w.rule[r])}</li>`).join("")}</ul><p>${say(w.rule.why)}</p>`);
  if (step === "code") return `${live ? codePanel(pid) : codeBlock(D.code[pid].fix)}<p>${say(w.code.why)}</p>`;
  if (step === "eval") return ask(`<p class="chip">${esc(name("metrics", P.eval.metric))}</p><p class="soft">${say(X.metrics?.[P.eval.metric]?.what ?? "")}</p><p><b>${esc(txt("own.test"))}:</b> ${say(testName(pid, P.eval.test))}</p><p>${say(w.eval.why)}</p>`);
  if (step === "talk") return TALK.map((k) => `<h3>${esc(plain(w.talk[k].q))}</h3>` + (live ? asked(`${pid}-talk`, `${pid}-talk-${k}`, talkPick(pid, k, `${pid}-${k}` + today()), `<p>${say(w.talk[k].a)}</p>`) : `<p>${say(w.talk[k].a)}</p>`)).join("")
    + `<h3>${esc(txt("own.swaps"))}</h3>${Object.entries(P.swaps).map(([s, { fits }]) => { const head = `<p><b>«${esc(plain(w.swap[s].from))}» → «${esc(plain(w.swap[s].to))}»</b></p>`, body = `<p class="chip">${esc(txt(fits ? "own.fits" : "own.nofit"))}</p><p>${say(w.swap[s].why)}</p>`; return head + (live ? asked(`${pid}-talk`, `${pid}-swap-${s}`, swapPick(pid, s), body) : body); }).join("")}`;
  return "";
}
// A question shown with its answer asks first, with the options of its check. Once known, the answer shows at once.
function asked(known, id, pick, body) {
  return !pick || knows(knownNow()[known]) ? body : tryFirst(id, pick, body);
}
const ownPick = (pid, step) => ownQuestion(pid, step, `${pid}-${step}` + today()).steps.find((x) => x.kind === "pick");
const talkPick = (pid, kind, seed) => textPick(txt("ask.talk"), pid, [pid, ...D.path.filter((x) => x !== pid && W()[x].talk?.[kind])], (x) => plain(W()[x].talk[kind].a), seed);
const swapPick = (pid, s) => ({ kind: "pick", title: `«${plain(W()[pid].swap[s].from)}» → «${plain(W()[pid].swap[s].to)}». ${txt("ask.swap")}`, right: PROB[pid].swaps[s].fits, why: plain(W()[pid].swap[s].why), options: [true, false].map((v) => ({ v, label: txt(v ? "own.fits" : "own.nofit") })) });
function part(id, pid) {
  const s = spot(id);
  if (s.kind === "detail") return block(id, name("details", s.name), plainBody("details", s.name));
  if (s.kind === "term") return block(id, name("terms", s.name), plainBody("terms", s.name));
  if (s.kind === "metric") return block(id, name("metrics", s.name), plainBody("metrics", s.name));
  if (s.kind === "how") return block(id, txt("how.title"), `<p>${esc(txt(`step.${s.name}.how`))}</p>`);
  if (s.kind === "t") return block(id, name("techniques", s.name), techBody(s.name));
  return block(id, `${title(pid)}: ${sname(s.step)}`, ownBody(pid, s.step, true));
}

/* ---------- the code of an incident: change it, run the tests ---------- */
const typed = {};                                                 // what the reader typed, by incident, until the page is closed
const R = { pid: "", state: "", result: null };
function codePanel(pid) {
  const code = typed[pid] ?? D.code[pid].start, res = R.pid === pid ? R.result : null, rows = res?.rows;
  const said = R.pid === pid && R.state ? `<p class="small soft">${esc(txt("own." + R.state))}</p>`
    : res?.slow ? `<p class="miss">${esc(txt("own.slow", { n: res.slow }))}</p>` : res?.failed ? `<p class="miss">${esc(txt("own.failed"))}</p>`
    : res?.error ? `<p class="miss">${esc(txt("own.error"))} <code>${esc(res.error)}</code></p>` : rows ? `<p><b>${esc(txt("own.passed", { n: rows.filter((r) => r.ok).length, all: rows.length }))}</b></p>` : "";
  const tests = Object.keys(W()[pid].tests).map((t) => { const r = rows?.find((x) => x.name === t); return `<li class="${r ? (r.ok ? "ok" : "bad") : ""}">${r ? (r.ok ? "✓" : "✗") : "·"} ${say(testName(pid, t))}${r && !r.ok && r.said ? `<br><code class="small">${esc(r.said)}</code>` : ""}</li>`; }).join("");
  return `<p class="small soft">${esc(txt("own.edit"))}</p><textarea class="editor" id="ed" spellcheck="false" rows="${code.split("\n").length + 1}">${esc(code)}</textarea>
    <p class="tools"><button class="btn main" data-run>${esc(txt("own.run"))}</button><button class="btn" data-code="fix">${esc(txt("own.showfix"))}</button><button class="btn flat" data-code="start">${esc(txt("own.reset"))}</button></p>
    <div aria-live="polite">${said}</div><h3>${esc(txt("own.tests"))}</h3><ul class="plain tests">${tests}</ul>`;
}
async function runCode(pid) {
  typed[pid] = $("ed").value;
  Object.assign(R, { pid, state: "loading", result: null });
  drawOne();
  const result = await runner(typed[pid], D.code[pid].test, (state) => { R.state = state; drawOne(); });
  Object.assign(R, { state: "", result });
  drawOne();
}

/* ---------- the page of one incident ---------- */
const O = { pid: D.path[0], step: STEPS[0], turn: 0 };
const MARKS = { budget: (k) => k === "b", technique: (k) => k === "t", talk: (k) => k.startsWith("s-") };
const marksFor = (pid, step) => W()[pid].marks.filter((m) => MARKS[step]?.(m.key));
const nextOf = (pid, step) => { const i = STEPS.indexOf(step); if (i < STEPS.length - 1) return `${pid}-${STEPS[i + 1]}`; return D.path[D.path.indexOf(pid) + 1] ?? ""; };
function drawOne() {
  const { pid, step } = O, P = PROB[pid], marks = marksFor(pid, step), next = nextOf(pid, step);
  const tabs = STEPS.map((s, i) => `<a href="#${pid}-${s}" class="tab${s === step ? " now" : ""}${!openIn(pid, s).length ? " done" : ""}${lostIn(pid).includes(s) ? " lost" : ""}"${s === step ? ' aria-current="step"' : ""}><span>${i + 1}</span>${esc(sname(s))}</a>`).join("");
  $("one").innerHTML = `<div class="phead"><p class="small soft">${num(pid)} / ${D.path.length} · ${esc(txt("level." + P.level))} · ${esc(name("techniques", P.main))}</p><h1>${esc(title(pid))}</h1></div>
    <nav class="tabs" aria-label="${esc(txt("problem.steps"))}">${tabs}</nav>
    <div class="two"><div class="left"><h3>${esc(txt("problem.statement"))}</h3><p class="sheet">${marked(W()[pid].text, marks)}</p>
      <p class="small soft">${esc(MARKS[step] ? (marks.length ? txt("problem.marked") : txt("problem.nomarks")) : "")}</p></div>
    <div class="right"><h2>${esc(txt(`step.${step}.ask`))}</h2><div class="shares">${Sec.items(pid, step).map((id) => part(id, pid)).join("")}</div>
      ${passed(pid) && step === "talk" ? `<div class="note"><p>${esc(txt("learn.done"))}</p></div>` : ""}
      ${next ? `<p class="tools gap"><a class="btn main" href="#${next}">${esc(next.startsWith(pid + "-") ? txt("learn.next") + ": " + sname(next.slice(pid.length + 1)) : txt("learn.nextproblem") + ": " + title(next))}</a></p>` : ""}</div></div>`;
  const now = document.querySelector(".tab.now"), bar = now?.parentElement;
  if (bar) bar.scrollLeft = now.offsetLeft - (bar.clientWidth - now.offsetWidth) / 2;   // the step stands in view on a phone
}
$("one").addEventListener("click", (e) => {
  const turn = e.target.closest("[data-turn]"), run = e.target.closest("[data-run]"), code = e.target.closest("[data-code]");
  if (turn) { O.turn = +turn.dataset.turn; drawOne(); document.querySelector(`[data-turn="${O.turn + 1}"]`)?.focus({ preventScroll: true }); }
  if (run) runCode(O.pid);
  if (code) { typed[O.pid] = D.code[O.pid][code.dataset.code]; if (R.pid === O.pid) R.result = null; drawOne(); }
});
$("one").addEventListener("input", (e) => { if (e.target.id === "ed") typed[O.pid] = e.target.value; });

/* ---------- learning: the path ---------- */
function drawLearn() {
  const first = firstOpen(), due = dueNow(Object.fromEntries(Object.entries(knownNow()).filter(([id]) => exists(id))), today()).length;
  $("today").innerHTML = `<p class="tools gap">${first ? `<a class="btn main" href="#${first}-${openStep(first)}">${esc(Object.keys(knownNow()).length ? txt("learn.go") : txt("learn.start"))}</a>` : ""}${due ? `<a class="btn" href="#check">${esc(txt("check.due", { n: due }))}</a>` : ""}</p>`;
  $("path").innerHTML = D.path.map((pid) => `<li><a href="#${pid}"><span class="small soft">${num(pid)} · ${esc(txt("level." + PROB[pid].level))} · ${esc(name("techniques", PROB[pid].main))}</span><b>${esc(title(pid))}</b>${dashes(STEPS.length, passed(pid) ? STEPS.length : STEPS.indexOf(openStep(pid)), txt("learn.steps", { n: doneIn(pid).length, all: STEPS.length }))}</a></li>`).join("");
  drawCopy();
  drawSync();
}

/* ---------- the pages of shared things ---------- */
const inProblems = (test) => D.path.filter(test).map((pid) => `<a href="#${pid}">${esc(title(pid))}</a>`).join(", ");
function drawTechniques() {
  $("techniques").innerHTML = `<h1>${esc(txt("techniques.title"))}</h1><p class="lead">${esc(txt("techniques.lead"))}</p><div class="grid">${Object.keys(D.techniques).map((t) => block("t-" + t, name("techniques", t), techBody(t) + `<p class="small soft">${esc(txt("techniques.in"))} ${inProblems((pid) => PROB[pid].main === t) || esc(txt("techniques.none"))}</p>`)).join("")}</div>`;
}
function drawTerms() {
  const group = (head, ids, kind, table) => `<h2 class="gap">${esc(head)}</h2><div class="grid">${ids.map((x) => block(`${kind}-${x}`, name(table, x), plainBody(table, x))).join("")}</div>`;
  $("terms").innerHTML = `<h1>${esc(txt("terms.title"))}</h1><p class="lead">${esc(txt("terms.lead"))}</p>`
    + STEPS.filter((s) => Object.values(D.terms).some((t) => t.step === s)).map((s) => group(sname(s), Object.keys(D.terms).filter((t) => D.terms[t].step === s), "term", "terms")).join("")
    + group(txt("terms.details"), Object.keys(D.details), "detail", "details") + group(txt("terms.metrics"), Object.keys(D.metrics), "metric", "metrics");
}
function drawFacts() {
  $("facts").innerHTML = `<h1>${esc(txt("facts.title"))}</h1><p class="lead">${esc(txt("facts.lead"))}</p><ul class="plain facts">${Object.entries(D.facts).map(([id, f]) => `<li id="fact-${id}"><b>${esc(typeof f.value === "string" ? f.value : f.value[U.lang])}</b><br><span class="small soft">${esc(txt("facts." + f.kind))} · ${esc(txt("facts.checked"))} ${esc(f.checked)}${f.stale ? ` · <span class="miss">${esc(txt("facts.stale"))}</span>` : ""} · <a href="${esc(f.source)}" target="_blank" rel="noopener">${esc(txt("facts.source"))}</a></span></li>`).join("")}</ul>`;
}

/* ---------- faces and questions: what the check asks about every address ---------- */
function face(id) {
  const s = spot(id);
  if (!s) return null;
  const n = s.name;
  if (s.kind === "detail") return D.details[n] && { name: name("details", n), ask: txt("ask.detail"), back: () => plainBody("details", n) };
  if (s.kind === "term") return D.terms[n] && { name: name("terms", n), ask: txt("ask.term"), back: () => plainBody("terms", n) };
  if (s.kind === "metric") return D.metrics[n] && { name: name("metrics", n), ask: txt("ask.metric"), back: () => plainBody("metrics", n) };
  if (s.kind === "how") return D.steps[n]?.shared.includes("how") ? { name: sname(n), ask: txt("ask.how"), back: () => `<p>${esc(txt(`step.${n}.how`))}</p>` } : null;
  if (s.kind === "t") return D.techniques[n] && { name: name("techniques", n), ask: txt("ask.technique"), back: () => techBody(n) };
  return { name: `${title(s.pid)}: ${sname(s.step)}`, ask: txt(`step.${s.step}.ask`), back: () => ownBody(s.pid, s.step) };
}
function home(id) {
  const s = spot(id);
  if (!s) return "learn";
  if (s.kind === "own") return id;
  if (s.kind === "how") return `${D.path[0]}-${s.name}`;
  return id;
}
const textPick = (title, right, all, text, seed) => ({ kind: "pick", title, right, options: amongFour(right, all.filter((x) => x !== right), seed).map((v) => ({ v, label: text(v), long: true })) });
const namePick = (title, right, all, label, seed) => ({ kind: "pick", title, right, options: amongFour(right, all.filter((x) => x !== right), seed).map((v) => ({ v, label: label(v) })) });
const sizes = (value, unit, seed) => ({ kind: "pick", title: txt("check.estimate"), right: value, options: amongFour(value, [0.01, 0.1, 10, 100].map((f) => +(value * f).toPrecision(3)), seed).map((v) => ({ v, label: fmt(v, unit) })) });
const daily = (list) => list[today() % list.length];
function words(pid, test, title = "") {
  const all = W()[pid].marks, marks = all.filter((m) => test(m.key)), near = all.filter((m) => !test(m.key));
  return marks.length ? [{ kind: "words", title, marks, near, need: Math.min(2, marks.length) }] : [];
}
function question(id) {
  const s = spot(id), f = face(id), seed = id + today(), q = { name: f.name, ask: f.ask, back: f.back }, n = s.name;
  if (s.kind === "detail") return { ...q, steps: [textPick(q.ask, n, Object.keys(D.details), (x) => plain(X.details?.[x]?.what ?? x), seed)] };
  if (s.kind === "term") { const same = Object.keys(D.terms).filter((t) => D.terms[t].step === D.terms[n].step); return { ...q, steps: [textPick(q.ask, n, same.length > 3 ? same : Object.keys(D.terms), (t) => plain(X.terms?.[t]?.what ?? t), seed)] }; }
  if (s.kind === "metric") return { ...q, steps: [textPick(q.ask, n, Object.keys(D.metrics), (x) => plain(X.metrics?.[x]?.what ?? x), seed)] };
  if (s.kind === "how") return { ...q, steps: [textPick(q.ask, n, STEPS.filter((x) => D.steps[x].shared.includes("how")), (x) => txt(`step.${x}.how`), seed)] };
  if (s.kind === "t") return { ...q, steps: [textPick(txt("ask.technique"), n, Object.keys(D.techniques), (t) => plain(X.techniques?.[t]?.idea ?? t), seed), textPick(txt("ask.signs"), n, Object.keys(D.techniques), (t) => plain(X.techniques?.[t]?.signs ?? t), seed + "s")] };
  return { ...q, ...ownQuestion(s.pid, s.step, seed) };
}
function ownQuestion(pid, step, seed) {
  const P = PROB[pid], w = W()[pid], text = w.text, why = (x) => plain(w[x].why);
  if (step === "budget") { const e = daily(P.estimates); return { text, steps: [...words(pid, (k) => k === "b"), { ...sizes(e.answer, e.unit, seed), title: plain(w.budget[e.id]) }] }; }
  if (step === "technique") return { text, steps: [...words(pid, (k) => k === "t"), { ...namePick(txt("ask.pick"), P.main, Object.keys(D.techniques), (t) => name("techniques", t), seed), why: why("technique") }] };
  if (step === "trace") { const turns = D.traces[pid].turns.map((_, i) => i + 1); return { figure: () => traceShort(pid), steps: [{ ...namePick(txt("ask.turn"), P.trace.stop, turns, (i) => txt("trace.turn", { n: i }), seed), why: why("trace") }] }; }
  if (step === "where") return { text, steps: [{ kind: "pick", title: txt("ask.where"), right: P.where.right, options: mixUp(P.where.options, seed).map((v) => ({ v, label: name("layers", v), sub: plain(X.layers?.[v]?.what) })), why: why("where") }] };
  if (step === "rule") return { text, steps: [{ ...textPick(txt("ask.rule"), P.rule.right, P.rule.options, (r) => plain(w.rule[r]), seed), why: why("rule") }] };
  if (step === "code") return { figure: () => withGap(pid), steps: [{ kind: "pick", title: txt("ask.gap"), right: P.code.gap.trim(), why: why("code"), options: mixUp([P.code.gap, ...P.code.wrong].map((l) => l.trim()), seed).map((v) => ({ v, code: v })) }] };
  if (step === "eval") return { text, steps: [{ kind: "pick", title: txt("ask.eval"), right: P.eval.metric, why: why("eval"), options: mixUp(P.eval.metrics, seed).map((v) => ({ v, label: name("metrics", v), sub: plain(X.metrics?.[v]?.what) })) }] };
  const kind = daily(TALK);
  return { lead: plain(w.talk[kind].q), steps: [talkPick(pid, kind, seed), ...Object.keys(P.swaps).map((s) => swapPick(pid, s))] };
}

/* ---------- routing: every view has an address ---------- */
const VIEWS = { learn: drawLearn, one: drawOne, check: drawCheck, techniques: drawTechniques, terms: drawTerms, facts: drawFacts };
const PAGES = { detail: "terms", term: "terms", metric: "terms", t: "techniques" };
let shown = "";
function route() {
  const id = decodeURIComponent(location.hash.slice(1)) || "learn", s = spot(id);
  let view = VIEWS[id] ? id : "learn", focus = "";
  if (id.startsWith("sync-")) { offerCode(readCode(id.slice(5))); view = "learn"; }
  else if (PROB[id]) { Object.assign(O, { pid: id, step: openStep(id) ?? STEPS[0] }); view = "one"; }
  else if (s?.kind === "own") { if (O.pid !== s.pid) O.turn = 0; Object.assign(O, { pid: s.pid, step: s.step }); view = "one"; }
  else if (s && PAGES[s.kind]) { view = PAGES[s.kind]; focus = "b-" + id; }
  else if (s) { location.replace("#" + home(id)); return; }
  if (view === "check" && shown !== "check" && (!Q.q || Q.over)) startCheck();
  for (const el of document.querySelectorAll("main>section")) el.classList.toggle("on", el.id === "v-" + view);
  for (const a of document.querySelectorAll("nav a")) a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + (view === "one" ? "learn" : view));
  VIEWS[view]();
  if (focus && $(focus)) { $(focus).querySelector("details").open = true; $(focus).scrollIntoView({ block: "start" }); }
  else if (shown !== view + O.pid + O.step) scrollTo(0, 0);
  shown = view === "one" ? view + O.pid + O.step : view;
  document.title = view === "one" ? `${title(O.pid)}: ${sname(O.step)} | AI agents` : txt("page.title");
}
addEventListener("hashchange", route);
route();
