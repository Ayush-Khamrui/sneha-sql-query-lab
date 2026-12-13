"use strict";

const element = id => document.getElementById(id);
const progressKey = "query-lab-progress-v1";
const loginKey = "query-lab-session-v1";
const phaseStarts = [0, 5, 10, 15];
const escapeHTML = value => String(value).replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const progress = JSON.parse(localStorage.getItem(progressKey) || "{}");
const finished = index => course[index].tasks.every((_, task) => progress[`${index}:${task}`]);
let currentTask = 0;
let pageToken = 0;
const drafts = new Map();

function signIn(active) {
  if (active) sessionStorage.setItem(loginKey, "1");
  else sessionStorage.removeItem(loginKey);
  element("login").hidden = active;
  element("workspace").hidden = !active;
  element("account").hidden = !active;
  if (active) render();
}

element("login-form").addEventListener("submit", event => {
  event.preventDefault();
  const valid = element("username").value.trim() === "sneha" && element("password").value === "sneha";
  const error = element("login-error");
  error.hidden = valid;
  error.textContent = valid ? "" : "Check the username and password.";
  if (valid) {
    event.target.reset();
    signIn(true);
  }
});
element("logout").addEventListener("click", () => {
  pageToken += 1;
  signIn(false);
  element("username").focus();
});

function dayLink(index, active, title = course[index].title) {
  return `<a href="#day-${index + 1}" ${index === active ? 'aria-current="page"' : ""}>${escapeHTML(title)}</a>`;
}

function renderNavigation(active) {
  const count = course.filter((_, index) => finished(index)).length;
  element("progress").value = count;
  element("progress-text").textContent = `${count} of ${course.length} days complete`;
  const link = (hash, title) => `<a href="#${hash}" ${location.hash.slice(1) === hash || (hash === "overview" && !location.hash) ? 'aria-current="page"' : ""}>${title}</a>`;
  element("navigation").innerHTML = link("overview", "Course overview") + link("interview", "Interview patterns") +
    phases.map((phase, group) => `<details ${group === Math.floor(Math.max(active, 0) / 5) ? "open" : ""}>
      <summary>${phase}</summary>
      ${course.slice(phaseStarts[group], phaseStarts[group] + 5).map((day, offset) => {
        const index = phaseStarts[group] + offset;
        return `<a href="#day-${index + 1}" ${index === active ? 'aria-current="page"' : ""}>
          <span class="day-no">${index + 1}</span><span>${escapeHTML(day.title)}</span>
          ${finished(index) ? '<span class="nav-done" aria-label="Complete">✓</span>' : ""}</a>`;
      }).join("")}</details>`).join("");
}

function overview() {
  const next = course.findIndex((_, index) => !finished(index));
  return `<header class="hero"><p class="eyebrow">20 days · 5 hours a day</p>
    <h1>Your SQL course</h1><p>Work through the lessons, run each example in SQLite, and practise explaining the business question behind your query.</p>
    <a class="primary" href="#day-${next < 0 ? 20 : next + 1}">${next < 0 ? "Review capstone" : next === 0 ? "Start Day 1" : `Continue to Day ${next + 1}`}</a></header>
    <div class="overview-grid">${phases.map((phase, group) => `<section class="card">
    <h3>${phase}</h3><ol start="${phaseStarts[group] + 1}">${course.slice(phaseStarts[group], phaseStarts[group] + 5).map((_, offset) => `<li>${dayLink(phaseStarts[group] + offset)}</li>`).join("")}</ol></section>`).join("")}</div>
    <section class="card schedule"><h2>Your five-hour study plan</h2><ul>
    ${timetable.map(([name, time, instructions]) => `<li><strong>${name}</strong><span>${time}</span><span>${instructions}</span></li>`).join("")}</ul></section>`;
}

function interview() {
  return `<header class="hero"><p class="eyebrow">Data analyst and business analyst</p>
    <h1>Interview patterns</h1><p>Recognize the pattern, write the query, and explain how you would verify the result.</p></header>
    <section class="card table-wrap"><table class="patterns"><thead><tr><th>Question pattern</th><th>SQL approach</th><th>What to explain</th><th>Practise</th></tr></thead><tbody>
    ${interviewPatterns.map(([pattern, approach, explanation, day]) => `<tr><td>${pattern}</td><td>${approach}</td><td>${explanation}</td><td>${dayLink(day - 1, -1, `Day ${day}`)}</td></tr>`).join("")}</tbody></table></section>
    <section class="card mock"><h2>Mock interview checklist</h2><ul><li>Clarify the metric, population, time window and treatment of ties.</li><li>Say what one output row represents and where each number comes from.</li><li>Check one group by hand. Explain how the query handles missing rows and duplicates.</li><li>State the business implication and one limitation.</li></ul>
    <div class="row"><a class="button-link" href="#day-18">Data analyst drill</a><a class="button-link" href="#day-19">Business analyst mock</a><a class="button-link" href="#day-20">Final capstone</a></div></section>`;
}

function lessonPage(index) {
  const day = course[index];
  return `<header class="hero"><p class="eyebrow">Day ${index + 1} of 20 · ${phases[Math.floor(index / 5)]}</p>
  <h1>${escapeHTML(day.title)}</h1><p class="focus">${escapeHTML(day.focus)}</p></header>
  <div class="lesson-layout"><div class="lesson-copy">
  <section class="card"><h2>Lesson</h2>${day.notes.map(note => `<p>${escapeHTML(note)}</p>`).join("")}</section>
  <section class="card"><h2>Worked example</h2><p>${escapeHTML(day.walkthrough[0])}</p><pre>${escapeHTML(day.walkthrough[1])}</pre>
  <button type="button" class="quiet" id="example">Run worked example</button></section>
  <details class="card schema"><summary>Dataset schema</summary><dl>${schema.map(([table, columns]) => `<dt>${table}</dt><dd><code>${columns}</code></dd>`).join("")}</dl></details></div>
  <section id="lab" class="card lab" aria-label="SQL practice editor"></section></div>
  <div class="row between lesson-controls">
  ${index > 0 ? `<a class="button-link" href="#day-${index}">Previous day</a>` : '<a class="button-link" href="#overview">Overview</a>'}
  ${index < course.length - 1 ? `<a class="button-link" href="#day-${index + 2}">Next day</a>` : '<a class="button-link" href="#interview">Interview patterns</a>'}</div>`;
}

function renderTask(index) {
  const day = course[index], task = day.tasks[currentTask], key = `${index}:${currentTask}`;
  pageToken += 1;
  element("lab").innerHTML = `
    <div class="tab-list" aria-label="Practice exercises">${day.tasks.map((item, taskIndex) =>
      `<button type="button" class="quiet" data-task="${taskIndex}" aria-pressed="${taskIndex === currentTask}">${item.type === "Interview" ? "Interview" : `Lab ${taskIndex + 1}`}${progress[`${index}:${taskIndex}`] ? " ✓" : ""}</button>`).join("")}</div>
    <h2>${escapeHTML(task.title)}</h2><p class="task-prompt">${escapeHTML(task.prompt)}</p>
    <label for="sql" class="editor-label">SQL editor</label><textarea id="sql" spellcheck="false" autocapitalize="off" placeholder="Write your SQLite query here"></textarea>
    <div class="row editor-actions"><button class="primary" id="run">Run SQL</button><button class="quiet" id="check">Check answer</button><button class="quiet" id="clear">Clear</button></div>
    <div id="result" class="result" role="status"><p>Results appear here.</p></div>
    <details><summary>Hint</summary><p>${escapeHTML(task.hint)}</p></details>
    <details><summary>Worked solution</summary><pre>${escapeHTML(task.sql)}</pre><button class="quiet" id="solution">Run solution</button></details>`;
  const editor = element("sql");
  editor.value = drafts.get(key) || "";
  editor.addEventListener("input", () => drafts.set(key, editor.value));
  editor.addEventListener("keydown", event => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      execute(editor.value);
    }
  });
  const sample = sql => {
    editor.value = sql;
    drafts.set(key, sql);
    execute(sql);
  };
  element("example").onclick = () => sample(day.walkthrough[1]);
  element("solution").onclick = () => sample(task.sql);
  element("run").onclick = () => execute(editor.value);
  element("check").onclick = () => execute(editor.value, task.sql, key);
  element("clear").onclick = () => {
    editor.value = "";
    drafts.delete(key);
    editor.focus();
  };
  for (const button of element("lab").querySelectorAll("[data-task]")) {
    button.onclick = () => {
      currentTask = Number(button.dataset.task);
      renderTask(index);
      element("lab").querySelector(`[data-task="${currentTask}"]`).focus();
    };
  }
}

function runWorker(request) {
  return new Promise((resolve, reject) => {
    const worker = new Worker("./sql-worker.js");
    const finish = (callback, result) => {
      clearTimeout(timer);
      worker.terminate();
      callback(result);
    };
    const timer = setTimeout(() => finish(reject, new Error("The query timed out. Try a smaller query.")), 12000);
    worker.onmessage = ({ data }) => finish(resolve, data);
    worker.onerror = () => finish(reject, new Error("SQLite could not load. Check your internet connection and try again."));
    worker.postMessage(request);
  });
}

async function execute(sql, reference, key) {
  const token = ++pageToken;
  const target = element("result");
  if (!sql.trim()) {
    target.textContent = "Enter a SQL query first.";
    return;
  }
  target.textContent = "Running query…";
  try {
    const request = { sql, reference, ordered: reference ? /^\s*SELECT[\s\S]*\bORDER BY\b[^()]*$/i.test(reference.trim().replace(/;$/, "")) : false };
    const response = location.hostname === "127.0.0.1" && location.port === "8765"
      ? await fetch("/query", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) }).then(value => value.json())
      : await runWorker(request);
    if (token !== pageToken) return;
    if (response.error) throw new Error(response.error);
    if (response.passed) {
      progress[key] = true;
      localStorage.setItem(progressKey, JSON.stringify(progress));
      renderNavigation(Number(location.hash.slice(5)) - 1);
      const selected = element("lab").querySelector('[aria-pressed="true"]');
      if (!selected.textContent.endsWith(" ✓")) selected.textContent += " ✓";
    }
    target.innerHTML = reference ? response.passed
      ? '<p class="passed">Correct. Your result matches the expected output.</p>'
      : `<p>Keep trying. Expected ${response.expectedRows} rows and ${response.expectedColumns} columns. Check the values and column order.</p>` : "";
    if (!response.results.length) target.innerHTML += "<p>Query completed without a result table.</p>";
    for (const { columns, values } of response.results) {
      target.innerHTML += `<p>${values.length} rows${values.length > 100 ? " · showing the first 100" : ""}</p>
      <div class="table-wrap"><table><thead><tr>${columns.map(column => `<th scope="col">${escapeHTML(column)}</th>`).join("")}</tr></thead>
      <tbody>${values.slice(0, 100).map(row => `<tr>${row.map(value => value === null ? '<td class="null">NULL</td>' : `<td>${escapeHTML(value)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
  } catch (error) {
    if (token === pageToken) {
      target.innerHTML = `<p class="error">${escapeHTML(error.message)}</p>`;
    }
  }
}

function render() {
  pageToken += 1;
  currentTask = 0;
  const route = location.hash.slice(1), match = /^day-(\d+)$/.exec(route);
  const index = match ? Number(match[1]) - 1 : -1;
  if (course[index]) {
    element("content").innerHTML = lessonPage(index);
    renderTask(index);
  } else {
    element("content").innerHTML = route === "interview" ? interview() : overview();
  }
  renderNavigation(course[index] ? index : -1);
}

window.addEventListener("hashchange", () => {
  if (sessionStorage.getItem(loginKey) === "1") {
    render();
    window.scrollTo(0, 0);
  }
});
signIn(sessionStorage.getItem(loginKey) === "1");
