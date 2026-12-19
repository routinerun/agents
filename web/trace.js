/* The recorded run of an incident, turn by turn: the spans of a turn and what fills the context window.
   Data: D.traces[pid] = { window, more?, turns: [{ spans: [{ op, name, args?, result?, in?, out?, ms }], context: { part: tokens } }] }.
   Words of a turn: X.problems[pid].trace.turns[i]. Shaped after OpenTelemetry GenAI spans: chat, execute_tool, retrieval, invoke_agent. */
const PARTS = ["system", "tools", "chunks", "messages"];
const argsOf = (args) => (args ? Object.entries(args).map(([k, v]) => `${k}=${typeof v === "string" ? v : JSON.stringify(v)}`).join(", ") : "");
const callOf = (s) => (s.op === "chat" ? s.name : `${s.name}(${argsOf(s.args)})`);
// One line per turn: what was called. Used for the options of a question and in the short view.
const turnLabel = (pid, i) => `${txt("trace.turn", { n: i + 1 })}: ${D.traces[pid].turns[i].spans.filter((s) => s.op !== "chat" || s.result).map((s) => (s.op === "chat" ? `“${s.result}”` : callOf(s))).join(" → ")}`;
const total = (ctx) => Object.values(ctx).reduce((a, b) => a + b, 0);
function contextBar(ctx, window) {
  const all = total(ctx);
  return `<div class="ctx" role="img" aria-label="${esc(txt("trace.window", { n: all.toLocaleString(U.lang), all: window.toLocaleString(U.lang) }))}">${PARTS.filter((p) => ctx[p]).map((p) => `<i class="c-${p}" style="width:${(100 * ctx[p]) / window}%" title="${esc(txt("trace." + p))}: ${ctx[p]}"></i>`).join("")}</div>
    <p class="small soft legend">${PARTS.filter((p) => ctx[p]).map((p) => `<span><i class="c-${p}"></i>${esc(txt("trace." + p))} ${ctx[p].toLocaleString(U.lang)}</span>`).join("")}<span>${esc(txt("trace.window", { n: all.toLocaleString(U.lang), all: window.toLocaleString(U.lang) }))}</span></p>`;
}
const spanView = (s) => `<li class="span op-${s.op}"><span class="op">${esc(s.op)}</span> <code>${esc(callOf(s))}</code>${s.in ? ` <span class="small soft">${esc(txt("trace.in"))} ${s.in.toLocaleString(U.lang)} · ${esc(txt("trace.out"))} ${s.out}</span>` : ""} <span class="small soft">${s.ms} ${esc(txt("trace.ms"))}</span>${s.result ? `<div class="result">→ ${esc(s.result)}</div>` : ""}</li>`;
// at = how many turns are shown: 0 is before the first one.
function traceView(pid, at) {
  const t = D.traces[pid], turns = t.turns, notes = X.problems[pid].trace.turns, last = at === turns.length;
  const body = at ? `<h3>${esc(txt("trace.turn", { n: at }))}</h3><ul class="spans">${turns[at - 1].spans.map(spanView).join("")}</ul><p>${say(notes[at - 1])}</p>${last && t.more ? `<p class="soft">${esc(txt("trace.more", { n: t.more }))}</p>` : ""}<h3>${esc(txt("trace.context"))}</h3>${contextBar(turns[at - 1].context, t.window)}`
    : `<p class="soft">${esc(txt("trace.before"))}</p>`;
  return `<div class="trace" data-trace="${pid}">${dashes(turns.length, at - 1, txt("trace.turn", { n: at }))}
    <p class="tools"><button class="btn main" data-turn="${at + 1}"${last ? " disabled" : ""}>${esc(txt("trace.next"))}</button><button class="btn" data-turn="${at - 1}"${at ? "" : " disabled"}>${esc(txt("trace.back"))}</button><button class="btn flat" data-turn="0"${at ? "" : " disabled"}>${esc(txt("trace.reset"))}</button></p>${body}</div>`;
}
// All turns at once, one line each: the picture next to a question.
const traceShort = (pid) => `<ol class="tshort">${D.traces[pid].turns.map((_, i) => `<li><code>${esc(turnLabel(pid, i).replace(/^[^:]+: /, ""))}</code></li>`).join("")}</ol>`;
