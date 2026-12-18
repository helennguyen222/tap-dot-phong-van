"use strict";
const $ = (id) => document.getElementById(id),
  val = (id) => $(id).value.trim(),
  msg = (m) => ($("notice").textContent = m),
  err = (m) => ($("err").textContent = m);
const groups = [
  "Chuyên môn",
  "Tình huống",
  "Hành vi (STAR)",
  "Phù hợp văn hóa",
];
const prefix = "tapdot:v1:";
function storage(id, value) {
  try {
    if (value === undefined)
      return JSON.parse(localStorage.getItem(prefix + id));
    if (value === null) localStorage.removeItem(prefix + id);
    else localStorage.setItem(prefix + id, JSON.stringify(value));
  } catch {
    $("warn").textContent =
      "Không truy cập được bộ nhớ. Hãy tải kết quả và kiểm tra dữ liệu trang trong trình duyệt.";
  }
}
let auth = storage("auth") || {},
  logs = storage("history"),
  candidate = false,
  busy = false,
  state,
  recognition;
if (!Array.isArray(logs)) logs = [];
const api = "https://generativelanguage.googleapis.com/v1beta/";
async function request(path, key, body, timeout = 90000) {
  let res;
  try {
    res = await fetch(api + path, {
      method: body ? "POST" : "GET",
      headers: {
        "x-goog-api-key": key,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw Error(
      "Chưa kết nối được Google. Kiểm tra mạng, trình duyệt và thử lại.",
    );
  }
  if (!res.ok) {
    const error = Error(
      res.status === 429
        ? "Đã hết hạn mức hoặc quá nhiều yêu cầu. Hãy thử lại sau."
        : res.status >= 500
          ? "Google đang bận. Thử lại sau."
          : body
            ? "Google từ chối yêu cầu. Kiểm tra key hoặc chọn model văn bản khác trong Cài đặt."
            : "Key không hợp lệ hoặc chưa được cấp quyền Gemini. Kiểm tra lại trong AI Studio.",
    );
    error.status = res.status;
    throw error;
  }
  return res.json();
}
async function run(fn) {
  if (busy) return;
  busy = true;
  let dialog = $("config").open,
    show = dialog ? err : msg;
  show("Đang xử lý…");
  document
    .querySelectorAll("button,select,#reply,#key,#free")
    .forEach((e) => (e.disabled = true));
  $("config").oncancel = (e) => e.preventDefault();
  try {
    await fn();
    show("");
  } catch (e) {
    show(
      e instanceof SyntaxError
        ? "Dữ liệu không đúng định dạng. Vui lòng thử lại."
        : e.message,
    );
  } finally {
    busy = false;
    document
      .querySelectorAll("button,select,#reply,#key,#free")
      .forEach((e) => (e.disabled = e.dataset.consent === "pending"));
    $("config").oncancel = null;
  }
}
function models() {
  $("model").replaceChildren(
    ...(auth.names || []).map(
      (n) => new Option(n.slice(7), n, false, n === auth.model),
    ),
  );
  $("connect").textContent = auth.key
    ? "Đã kết nối · Đổi model"
    : "Hướng dẫn lấy key";
}
models();
$("settings").onclick = $("connect").onclick = () => {
  err("");
  $("key").value = "";
  $("free").checked = false;
  $("config").showModal();
};
$("closeBtn").onclick = () => $("config").close();
$("save").onclick = () =>
  run(async () => {
    const key = val("key");
    if (!$("free").checked)
      throw Error(
        "Hãy xác nhận chi phí và quyền gửi dữ liệu trước khi kết nối.",
      );
    if (!key || /\s/.test(key)) throw Error("Vui lòng dán key hợp lệ.");
    let names = [],
      token = "";
    do {
      const r = await request(
        "models?pageSize=1000&pageToken=" + encodeURIComponent(token),
        key,
      );
      names.push(
        ...(r.models || [])
          .filter(
            (x) =>
              x.supportedGenerationMethods?.includes("generateContent") &&
              /^models\/[\w.-]+$/.test(x.name),
          )
          .map((x) => x.name),
      );
      token = r.nextPageToken;
    } while (token);
    const rank = (n) =>
      /image|audio|tts|robotics|computer-use|research|live/i.test(n)
        ? 0
        : /flash/i.test(n)
          ? 2
          : 1;
    const version = (n) => n.match(/\d+(?:\.\d+)*/)?.[0] || "0";
    names.sort(
      (a, b) =>
        rank(b) - rank(a) ||
        version(b).localeCompare(version(a), "en", { numeric: true }) ||
        Number(/lite/i.test(a)) - Number(/lite/i.test(b)) ||
        b.localeCompare(a, "en", { numeric: true }),
    );
    const tts = names.filter((n) => /tts/i.test(n));
    names = names.filter((n) => !tts.includes(n));
    if (!names.length) throw Error("Key này không có model tạo nội dung.");
    auth = { key, names, model: names[0], tts };
    ttsOptions();
    storage("auth", auth);
    models();
    $("key").value = "";
    $("config").close();
    msg("Đã kết nối Gemini.");
  });
$("model").onchange = () => {
  auth.model = val("model");
  storage("auth", auth);
};
$("clearBtn").onclick = async () => {
  if (
    !confirm(
      "Xóa key, lịch sử và phiên hiện tại của ứng dụng trên thiết bị này?",
    )
  )
    return;
  storage("auth", null);
  storage("history", null);
  await clearVideos();
  location.reload();
};
function role(c) {
  candidate = c;
  $("videoOptions").hidden = !c;
  $("hr").setAttribute("aria-pressed", !c);
  $("cv").setAttribute("aria-pressed", c);
  $("start").className = c ? "" : "yellow";
  $("start").textContent = c ? "Luyện bằng chữ" : "Tạo bộ câu hỏi →";
}
$("hr").onclick = () => role(false);
$("cv").onclick = () => role(true);
role(false);
const noReview = "Không có review được cung cấp.";
$("review").oninput = () =>
  ($("reviewNote").textContent = val("review")
    ? "Chỉ sử dụng review bạn dán, chưa được kiểm chứng."
    : noReview);
$("review").oninput();
function button(parent, label, fn, cls = "") {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  b.className = cls;
  parent.append(b);
  return b;
}
for (const [name, site] of Object.entries({
  Google: "",
  reviewcongty: "reviewcongty.com",
  Glassdoor: "glassdoor.com",
  ITviec: "itviec.com",
  LinkedIn: "linkedin.com/company",
}))
  button($("search"), name + " ↗", () => {
    if (!val("company")) {
      $("company").focus();
      return msg("Nhập tên công ty để tìm nhanh.");
    }
    window.open(
      "https://www.google.com/search?q=" +
        encodeURIComponent(val("company") + (site ? " site:" + site : "")),
      "_blank",
      "noopener,noreferrer",
    );
  });
const str = { type: "string" },
  obj = (properties) => ({
    type: "object",
    properties,
    required: Object.keys(properties),
  }),
  arr = (items, minItems, maxItems) => ({
    type: "array",
    items,
    minItems,
    maxItems,
  });
const schemas = {
  "video-grade": obj({
    transcript: str,
    score: { type: "integer", minimum: 1, maximum: 5 },
    feedback: str,
    tip: str,
  }),
  questions: obj({
    questions: arr(
      obj({
        group: { ...str, enum: groups },
        question: str,
        purpose: str,
        good: str,
        risk: str,
        probe: str,
      }),
      8,
      12,
    ),
  }),
  grade: obj({
    score: { type: "integer", minimum: 1, maximum: 5 },
    feedback: str,
    tip: str,
    follow: str,
  }),
  report: obj({ strengths: str, improve: str, tasks: arr(str, 3, 3) }),
};
function valid(x, s, k) {
  switch (s.type) {
    case "object":
      return x && s.required.every((i) => valid(x[i], s.properties[i], i));
    case "array":
      return (
        Array.isArray(x) &&
        x.length >= s.minItems &&
        x.length <= s.maxItems &&
        x.every((v) => valid(v, s.items))
      );
    case "integer":
      return Number.isInteger(x) && x >= 1 && x <= 5;
    default:
      return (
        typeof x === "string" &&
        (k === "follow" || x.trim()) &&
        (!s.enum || s.enum.includes(x))
      );
  }
}
async function ai(task, data, media) {
  const schema = schemas[task];
  for (let i = 0; i < 2; i++) {
    let r;
    try {
      r = await request(auth.model + ":generateContent", auth.key, {
        systemInstruction: { parts: [{ text: prompts.base + prompts[task] }] },
        contents: [
          {
            role: "user",
            parts: [{ text: JSON.stringify(data) }, ...(media ? [media] : [])],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      });
      const x = JSON.parse(
        r.candidates[0].content.parts
          .filter((p) => !p.thought)
          .map((p) => p.text)
          .join("")
          .trim()
          .replace(/^\x60{3}(?:json)?\s*/i, "")
          .replace(/\x60{3}$/, ""),
      );
      if (
        valid(x, schema) &&
        (task !== "questions" ||
          groups.every(
            (g) => x.questions.filter((q) => q.group === g).length >= 2,
          ))
      )
        return x;
    } catch (e) {
      if (!(e instanceof SyntaxError || e instanceof TypeError)) throw e;
    }
  }
  throw Error(
    "AI trả dữ liệu thiếu hoặc sai định dạng sau 2 lần. Hãy thử lại hoặc đổi model.",
  );
}
function sample() {
  return demoData.rows.map(
    ([question, purpose, good, risk, probe, ...a], i) => {
      const [score, feedback, tip] = a.splice(-3);
      return {
        group: groups[Math.floor(i / 2)],
        question,
        purpose,
        good,
        risk,
        probe,
        a,
        score,
        feedback,
        tip,
      };
    },
  );
}
function start(demo, mode = candidate) {
  if (!demo && !val("jd")) {
    $("jd").focus();
    return msg("Hãy dán mô tả công việc (JD).");
  }
  if (!demo && !auth.key) return $("settings").click();
  run(async () => {
    const input = demo
      ? { jd: demoData.jd }
      : Object.fromEntries(
          ["jd", "company", "info", "review"].map((k) => [k, val(k)]),
        );
    const qs = demo ? sample() : (await ai("questions", input)).questions;
    state = { input, qs, demo, answers: [], turns: [], scores: {} };
    if (mode === "video") devices(qs);
    else if (mode) chat();
    else {
      if (!demo) remember();
      kit();
    }
  });
}
$("start").onclick = () => start(false);
$("demo").onclick = () => start(true);
let panel;
function add(tag, text, cls = "", parent = panel) {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = cls;
  parent.append(e);
  return e;
}
function home() {
  if (location.hash.startsWith("#de="))
    history.replaceState(null, "", location.pathname + location.search);
  leaveVideo();
  recognition?.abort();
  $("result").hidden = true;
  $("home").hidden = false;
  msg("");
  scrollTo(0, 0);
}
function page(title) {
  leaveVideo();
  recognition?.abort();
  $("home").hidden = true;
  $("result").hidden = false;
  $("result").replaceChildren();
  msg("");
  panel = add("section", "", "", $("result"));
  button(panel, "← Trang chủ", home);
  add("h2", title);
  if (state && !state.video) {
    if (state.demo)
      add("p", "DEMO · " + demoData.title + " — " + demoData.jd, "score");
    add(
      "small",
      state.input.review
        ? "Có review do người dùng cung cấp, chưa kiểm chứng."
        : noReview,
    );
  }
  scrollTo(0, 0);
}
function remember() {
  state.date = new Date().toLocaleString("vi-VN");
  logs.unshift(state);
  logs = logs.slice(0, 10);
  storage("history", logs);
}
$("historyBtn").onclick = () => {
  state = null;
  page("Lịch sử trên thiết bị");
  videoHistory(panel);
  hrHistory();
  if (!logs.length)
    add(
      "p",
      "Chưa có kết quả. Tối đa 10 bộ câu hỏi và báo cáo gần nhất được lưu. Demo không lưu.",
    );
  logs.forEach((x) =>
    button(
      add("p", ""),
      x.date +
        " · " +
        (x.report ? "Báo cáo" : "Bộ câu hỏi") +
        " · " +
        x.input.jd.slice(0, 50),
      () => {
        state = x;
        x.report ? report() : kit();
      },
    ),
  );
};
function markdown() {
  const copy = panel.cloneNode(true);
  copy.querySelectorAll("button,select").forEach((e) => e.remove());
  return Array.from(copy.querySelectorAll("h2,h3,p,small"))
    .map(
      (e) =>
        (({ H2: "# ", H3: "## " })[e.tagName] || "") +
        e.textContent.replace(/</g, "&lt;"),
    )
    .join("\n\n");
}
function exportsRow() {
  const row = add("div", "", "row");
  button(row, "Sao chép tất cả", async () => {
    try {
      await navigator.clipboard.writeText(markdown());
      msg("Đã sao chép.");
    } catch {
      msg("Không truy cập được bảng nhớ. Hãy tải file .md.");
    }
  });
  button(
    row,
    "Tải .md",
    () => {
      const a = document.createElement("a");
      a.download = state?.report ? "bao-cao.md" : "cau-hoi.md";
      a.href = URL.createObjectURL(
        new Blob([markdown()], { type: "text/markdown;charset=utf-8" }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    },
    "yellow",
  );
  button(row, "In / Lưu PDF", () => window.print());
}
function kit() {
  page("Bộ câu hỏi phỏng vấn");
  button(
    panel,
    "Tạo bài phỏng vấn video →",
    () =>
      createExam(
        state.qs,
        state.demo
          ? { title: demoData.title }
          : { company: state.input.company },
      ),
    "yellow",
  );
  if (state.demo)
    button(panel, "Xem phỏng vấn mẫu →", () => start(true, true), "primary");
  exportsRow();
  add("h3", "Phiếu chấm năng lực");
  add(
    "p",
    "1 · Thiếu bằng chứng　2 · Còn thiếu　3 · Đạt　4 · Tốt　5 · Vượt yêu cầu",
  );
  for (const g of groups) {
    const row = add("div", "", "row"),
      label = add("p", "", "", row),
      select = add("select", "", "", row);
    select.setAttribute("aria-label", g);
    select.style.width = "95px";
    select.replaceChildren(
      ...["—", 1, 2, 3, 4, 5].map((v) => new Option(v, v)),
    );
    select.value = state.scores[g] || "—";
    select.onchange = () => {
      state.scores[g] = select.value;
      label.textContent = g + " · " + select.value + "/5";
      if (!state.demo) storage("history", logs);
    };
    select.onchange();
  }
  let n = 0;
  for (const g of groups) {
    add("h2", g);
    for (const q of state.qs.filter((q) => q.group === g)) {
      const box = add("article", "");
      add("h3", ++n + ". " + q.question, "", box);
      for (const [k, v] of Object.entries({
        purpose: "Mục đích",
        good: "Dấu hiệu tốt",
        risk: "Đáng lo",
        probe: "Đào sâu",
      }))
        add("p", v + " · " + q[k], "", box);
    }
  }
  exportsRow();
}
function feedback(a, box = panel) {
  const card = add("div", "", "score", box);
  add("h3", a.score + "/5 · " + a.feedback, "", card);
  add("p", "Gợi ý · " + a.tip, "", card);
}
function chat(done = false) {
  const { qs, answers, turns, demo, input } = state;
  const i = answers.length - Number(done),
    q = qs[i];
  page("Câu " + (i + 1) + " / " + qs.length + " · " + q.group);
  const progress = add("progress", "");
  progress.max = qs.length;
  progress.value = i + Number(done);
  add("h3", q.question);
  for (const t of turns) {
    add("p", t.answer, "answer");
    if (t.follow) add("p", t.follow);
  }
  if (done) {
    feedback(answers[i]);
    const last = i === qs.length - 1;
    button(
      panel,
      last ? "Xem báo cáo →" : "Câu tiếp theo →",
      () => {
        if (!last) {
          state.turns = [];
          chat();
          return;
        }
        run(async () => {
          state.report = demo
            ? demoData.report
            : await ai("report", { input, qs, answers });
          if (!demo) remember();
          report();
        });
      },
      "primary",
    );
    return;
  }
  if (demo)
    add(
      "p",
      "Đây là hội thoại mẫu có sẵn. Chọn nút bên dưới để xem từng lượt.",
      "muted",
    );
  else {
    const field = add("textarea", "");
    field.id = "reply";
    field.rows = 5;
    field.placeholder = "Câu trả lời của bạn…";
    field.setAttribute("aria-label", "Câu trả lời");
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (Speech) {
      const mic = button(panel, "Micro vi-VN", () => {
        try {
          if (recognition) {
            recognition.stop();
            return;
          }
          const r = new Speech();
          recognition = r;
          r.lang = "vi-VN";
          r.onresult = (e) =>
            (field.value +=
              (field.value ? " " : "") + e.results[0][0].transcript);
          r.onerror = () =>
            msg("Không nhận được giọng nói. Bạn có thể gõ câu trả lời.");
          r.onend = () => {
            recognition = null;
            mic.textContent = "Micro vi-VN";
          };
          r.start();
          mic.textContent = "Dừng micro";
        } catch {
          recognition = null;
          msg("Micro chưa sẵn sàng. Hãy nhập bằng bàn phím.");
        }
      });
      add(
        "p",
        "Khi bật micro, trình duyệt có thể gửi âm thanh tới dịch vụ nhận dạng giọng nói.",
        "muted",
      );
    }
  }
  button(
    panel,
    demo ? "Xem câu trả lời mẫu" : "Gửi câu trả lời",
    () =>
      run(async () => {
        const answer = demo ? q.a[turns.length] : val("reply");
        if (!answer) throw Error("Nhập câu trả lời trước khi gửi.");
        const grade = demo
          ? { ...q, follow: turns.length + 1 < q.a.length ? q.probe : "" }
          : await ai("grade", {
              input,
              question: q,
              turns,
              answer,
              remaining: 2 - turns.length,
            });
        const follow = turns.length < 2 ? grade.follow.trim() : "";
        turns.push({ answer, follow });
        if (!follow)
          answers.push({
            turns,
            score: grade.score,
            tip: grade.tip,
            feedback: grade.feedback,
          });
        chat(!follow);
      }),
    "yellow",
  );
}
function report() {
  const { answers, report: r, qs } = state;
  page("Báo cáo phỏng vấn");
  add(
    "h2",
    "Điểm trung bình · " +
      (answers.reduce((a, b) => a + b.score, 0) / answers.length).toFixed(1) +
      "/5",
  );
  exportsRow();
  add("h3", "Điểm mạnh");
  add("p", r.strengths);
  add("h3", "Điểm cần cải thiện");
  add("p", r.improve);
  add("h3", "3 việc nên luyện thêm");
  r.tasks.forEach((x, i) => add("p", i + 1 + ". " + x));
  answers.forEach((a, i) => {
    const box = add("article", "");
    add("h3", i + 1 + ". " + qs[i].question, "", box);
    for (const t of a.turns) {
      add("p", t.answer, "answer", box);
      if (t.follow) add("p", t.follow, "", box);
    }
    feedback(a, box);
  });
  if (state.demo) button(panel, "Xem bộ câu hỏi", () => start(true, false));
  exportsRow();
}
