"use strict";
const hiddenLimit = 5000;
const limitation =
  "Chỉ khóa trên cùng trình duyệt. Máy khác, ẩn danh hoặc xóa dữ liệu có thể làm lại. Chỉ phát hiện lượt khác khi mở cả hai bài trên cùng trình duyệt HR. Tệp và giờ có thể bị sửa.";
const exams = () => storage("exams") || [];
const localTime = (t) => new Date(t).toLocaleString("vi-VN");
const expired = (d) => d.expires && Date.parse(d.expires) < Date.now();
function createExam(qs, opt = {}) {
  state = null;
  page("Tạo bài phỏng vấn video");
  add("p", limitation, "score");
  const form = add("form", "");
  const title = field(form, "Vị trí", opt.title || "", "text"),
    label = field(
      form,
      "Mã ứng viên · Không dùng họ tên",
      opt.label || "",
      "text",
    );
  title.maxLength = 150;
  label.pattern = "[A-Za-z0-9_\\-]{1,32}";
  label.placeholder = "UV07";
  title.required = label.required = true;
  const expires = field(
    form,
    "Hạn bắt đầu theo giờ địa phương (tùy chọn)",
    "",
    "datetime-local",
  );
  if (opt.expires && !expired(opt)) {
    const t = new Date(opt.expires);
    expires.value = new Date(+t - t.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  }
  const { prep, answer, total } = times(form, {
    prep: 30,
    answer: 120,
    total: 0,
    ...opt,
  });
  total.parentElement.firstChild.textContent = "Tổng cả buổi (phút)";
  const count = add("h3", "", "", form);
  const checks = qs.map((q) => {
    const c = field(form, q.question, "", "checkbox");
    c.checked = true;
    return c;
  });
  function update() {
    const n = checks.filter((c) => c.checked).length;
    count.textContent = n + " câu đã chọn";
    total.min = Math.max(1, Math.ceil((n * answer.value) / 60));
    total.value =
      5 * Math.ceil((n * (+prep.value + +answer.value) + 180) / 300);
  }
  for (const el of [prep, answer, ...checks]) el.oninput = update;
  update();
  if (opt.total) total.value = opt.total / 60;
  button(
    panel,
    "Tạo link",
    () => {
      if (!form.reportValidity()) return;
      const full = qs.filter((q, i) => checks[i].checked);
      const d = {
        v: 1,
        id: uid().slice(0, 10),
        label: label.value,
        title: title.value.trim(),
        company: (opt.company || "").slice(0, 150),
        prep: +prep.value,
        answer: +answer.value,
        total: 60 * total.value,
        expires: expires.value ? new Date(expires.value).toISOString() : "",
        qs: full.map(({ question, group }) => ({
          group: group || "",
          question,
        })),
      };
      if (!validExam(d) || expired(d))
        return msg(
          "Kiểm tra vị trí, hạn và 1–15 câu hỏi, tối đa 400 ký tự mỗi câu.",
        );
      const item = { d, full, created: stamp(), attempts: [] };
      storage("exams", [item, ...exams()]);
      if (exams()[0]?.d.id !== d.id) return fullWarning();
      page("Link dành cho " + d.label);
      add(
        "p",
        "Chỉ gửi link này cho một ứng viên. Giữ dữ liệu trên trình duyệt này để đối chiếu khi nhận bài.",
      );
      showLink(d);
    },
    "yellow",
  );
}
function fullWarning() {
  msg("Không lưu được lịch sử HR. Hãy kiểm tra dung lượng trình duyệt.");
}
function showLink(d) {
  const link =
    location.href.split("#")[0] +
    "#de=" +
    btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(d))))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  const line = add("input", "");
  line.readOnly = true;
  line.value = link;
  line.setAttribute("aria-label", "Link bài");
  button(
    panel,
    "Sao chép link",
    async () => {
      try {
        await navigator.clipboard.writeText(link);
        msg("Đã sao chép link.");
      } catch {
        line.select();
        msg("Hãy sao chép phần đã chọn.");
      }
    },
    "yellow",
  );
}
function validExam(d) {
  const text = (s, n) => typeof s === "string" && s.length <= n;
  return (
    d?.v === 1 &&
    text(d.id, 10) &&
    /^[\w-]{10}$/.test(d.id) &&
    text(d.label, 32) &&
    /^[\w-]+$/.test(d.label) &&
    text(d.title, 150) &&
    d.title.trim() &&
    text(d.company, 150) &&
    text(d.expires, 40) &&
    (!d.expires || Number.isFinite(Date.parse(d.expires))) &&
    [d.prep, d.answer, d.total].every(Number.isInteger) &&
    d.prep >= 0 &&
    d.prep <= 3600 &&
    d.answer > 0 &&
    d.answer <= 3600 &&
    d.total <= 86400 &&
    Array.isArray(d.qs) &&
    d.qs.length >= 1 &&
    d.qs.length <= 15 &&
    d.total >= d.answer * d.qs.length &&
    d.qs.every(
      (q) => text(q?.question, 400) && q.question.trim() && text(q.group, 100),
    )
  );
}
const attemptKey = (id) => "attempt:" + id;
const eventAt = (s, type, extra = {}) =>
  s.events.push({ t: stamp(), type, ...extra });
function lockAttempt(s, status) {
  const k = attemptKey(s.id),
    lock = { attempt: s.attempt, startedAt: s.startedAt, status };
  storage(k, lock);
  return put("attempts", prefix + k, lock).catch(full);
}
async function loadExam(d) {
  state = null;
  page("Phỏng vấn video một chiều");
  let lock = storage(attemptKey(d.id));
  try {
    lock ||= await get("attempts", prefix + attemptKey(d.id));
  } catch {
    return full();
  }
  if (lock) {
    const s = await get("sessions", d.id);
    if (!s) {
      add(
        "p",
        lock.status === "bi-ngat" || lock.status === "dang-lam"
          ? "Bài đã bị ngắt. Hãy báo HR để nhận bài mới."
          : "Bạn đã hoàn thành bài này. Video không còn trên thiết bị.",
      );
      return;
    }
    if (s.status === "dang-lam") {
      if (
        navigator.locks &&
        (await navigator.locks.query()).held.some(
          (x) => x.name === prefix + attemptKey(d.id),
        )
      )
        return add("p", "Bài đang mở ở tab khác. Không thể bắt đầu lại.");
      s.status = "bi-ngat";
      s.endedAt = stamp();
      while (s.answers.length < s.qs.length) {
        const i = s.answers.length;
        s.answers.push({
          n: i + 1,
          question: s.qs[i].question,
          file: "",
          seconds: 0,
          note: "Bị ngắt",
        });
      }
      eventAt(s, "bi-ngat");
      await lockAttempt(s, s.status);
      await persist(s);
    }
    return summary(s);
  }
  if (expired(d)) return add("p", "Bài phỏng vấn đã quá hạn.", "danger");
  add("h3", d.title + " · " + d.label);
  add(
    "p",
    "Nhà tuyển dụng gửi link này cho bạn. Hãy hỏi họ video sẽ được dùng và giữ trong bao lâu trước khi gửi.",
  );
  add(
    "p",
    "Bạn chỉ được làm một lần. Không quay lại được câu nào, nhưng được xem lại. Rời màn hình quá 5 giây, tải lại trang hoặc mất camera thì bài bị hủy và bạn cần xin HR bài mới. Thời gian cả buổi: " +
      d.total / 60 +
      " phút.",
    "score",
  );
  add(
    "p",
    d.qs.length +
      " câu · Chuẩn bị " +
      d.prep +
      " giây và trả lời " +
      d.answer +
      " giây mỗi câu. Thời gian xem lại tính vào tổng giờ. Đóng tab, chuyển trang, mất micro hoặc lỗi quay cũng hủy lượt.",
  );
  add(
    "p",
    "Hãy cắm sạc, bật Không làm phiền, tắt thông báo và dùng mạng ổn định để tải trang. Bạn có thể quay thử nhiều lần trước khi bắt đầu.",
  );
  const consent = field(
    panel,
    "Tôi đồng ý với quy tắc và việc ghi hình trên thiết bị này.",
    "",
    "checkbox",
  );
  button(
    panel,
    "Kiểm tra thiết bị",
    () =>
      consent.checked
        ? devices(d.qs, null, d)
        : msg("Hãy đọc và đồng ý với quy tắc trước."),
    "yellow",
  );
}
let releaseExam;
function readyExam(box, d) {
  voiceName = "";
  const go = button(
    box,
    "Tôi đã sẵn sàng, bắt đầu",
    async () => {
      if (testClip) return msg("Hãy dừng quay thử trước.");
      if (expired(d)) return msg("Bài phỏng vấn đã quá hạn.");
      if (!stream || stream.getTracks().some((t) => t.readyState !== "live"))
        return msg("Hãy kiểm tra lại thiết bị.");
      go.disabled = true;
      const { id, label, title, qs, prep, answer, total, expires, company } = d;
      const ua = navigator.userAgent;
      const device =
        (ua.match(/iPhone|iPad|Android|Windows|Macintosh|Linux/)?.[0] ||
          "Khác") +
        " · " +
        (ua.match(/(?:Edg|Firefox|Chrome|CriOS)\/\d+/)?.[0] ||
          (/Safari/.test(ua) ? "Safari" : "Khác"));
      const s = {
        v: 1,
        mode: "bai-hr",
        id,
        label,
        title,
        qs,
        expires,
        company,
        device,
        settings: { prep, answer, total, retakes: 0 },
        attempt: uid(),
        startedAt: stamp(),
        status: "dang-lam",
        answers: [],
        events: [],
      };
      const k = attemptKey(id);
      if (storage(k)) return loadExam(d);
      try {
        const lock = {
          status: s.status,
          startedAt: s.startedAt,
          attempt: s.attempt,
        };
        await transaction(["attempts", "sessions"], (db) => {
          db("attempts").add(lock, prefix + k);
          db("sessions").put(s, id);
        });
        storage(k, lock);
        if (navigator.locks)
          navigator.locks.request(
            prefix + k,
            () => new Promise((resolve) => (releaseExam = resolve)),
          );
        begin(s);
      } catch {
        msg(
          "Không khóa được lượt. Kiểm tra bộ nhớ hoặc mở lại link để xem trạng thái.",
        );
      }
    },
    "yellow",
  );
}
function watchExam(s, finish) {
  let away = null,
    timer;
  function abort() {
    finish("bi-ngat");
  }
  function check() {
    if (away !== null && Date.now() - away > hiddenLimit) return abort();
    if (document.hidden && away === null) {
      away = Date.now();
      timer = setTimeout(check, hiddenLimit + 20);
    } else if (!document.hidden && away !== null) {
      clearTimeout(timer);
      eventAt(s, "roi-man-hinh", { seconds: (Date.now() - away) / 1000 });
      away = null;
      persist(s);
    }
  }
  document.addEventListener("visibilitychange", check);
  check();
  const exits = ["pagehide", "beforeunload", "hashchange"];
  exits.forEach((e) => window.addEventListener(e, abort));
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", check);
    exits.forEach((e) => window.removeEventListener(e, abort));
    releaseExam?.();
    releaseExam = null;
  };
}
function submissionNotice(s) {
  if (s.status === "bi-ngat")
    add(
      "p",
      "Bài phỏng vấn đã bị ngắt và không làm tiếp được. Hãy báo HR để nhận bài mới.",
      "danger",
    );
  else add("p", "Bạn đã hoàn thành bài này", "score");
  add(
    "p",
    "App không gửi video đi đâu cả. Hãy tải ZIP và tự gửi cho HR theo kênh đã dặn.",
  );
}
function routeExam() {
  try {
    const hash = location.hash.slice(4);
    if (hash.length > 40000 || !/^[\w-]+$/.test(hash)) throw Error();
    const d = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        Uint8Array.from(atob(hash.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
          c.charCodeAt(0),
        ),
      ),
    );
    if (!validExam(d)) throw Error();
    loadExam(d).catch(full);
  } catch {
    page("Link bài phỏng vấn không hợp lệ");
  }
}
function hrHistory() {
  add("h3", "Bài phỏng vấn video");
  add("small", limitation);
  const input = add("input", "");
  input.type = "file";
  input.accept = ".zip";
  input.hidden = true;
  button(panel, "Mở bài nộp", () => input.click(), "yellow");
  input.onchange = () =>
    run(async () => {
      try {
        await inspectZip(input.files[0]);
      } catch {
        throw Error(
          "Không đọc được bài nộp. Hãy kiểm tra ZIP và manifest.json.",
        );
      } finally {
        input.value = "";
      }
    });
  for (const item of exams()) {
    const { d, attempts, created } = item;
    const row = add("article", "");
    const label =
      attempts.length > 1
        ? "Làm lần " + attempts.length
        : !attempts.length
          ? "Đã gửi"
          : attempts[0].status === "bi-ngat"
            ? "Bị ngắt"
            : "Đã nộp";
    add("b", [d.label, d.id, localTime(created), label].join(" · "), "", row);
    button(row, "Xem link", () => {
      page(d.title + " · " + d.label);
      showLink(d);
    });
    button(row, "Tạo bài mới cho ứng viên này", () => createExam(item.full, d));
    for (const a of attempts)
      add(
        "p",
        localTime(a.startedAt) +
          " · " +
          a.attempt +
          " · " +
          a.grades
            .map((g) => g && [g.score, g.note].join(" "))
            .filter(Boolean)
            .join(" / "),
        "",
        row,
      );
  }
}
async function inspectZip(file) {
  let size = 0;
  const data = fflate.unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) => {
      if (!/^(manifest\.json|cau-\d\d\.(mp4|webm))$/.test(f.name)) return false;
      size += f.originalSize;
      if (
        size > 1024 ** 3 ||
        (f.name === "manifest.json" && f.originalSize > 512000) ||
        f.compression !== 0
      )
        throw Error();
      return true;
    },
  });
  const m = JSON.parse(fflate.strFromU8(data["manifest.json"]));
  if (
    m.v !== 1 ||
    m.mode !== "bai-hr" ||
    typeof m.attempt !== "string" ||
    !/^([\w-]{10,64})$/.test(m.attempt) ||
    !["hoan-thanh", "het-gio", "bi-ngat"].includes(m.status) ||
    !Array.isArray(m.answers) ||
    m.answers.length > 15 ||
    !Array.isArray(m.events)
  )
    throw Error();
  const list = exams(),
    item = list.find((x) => x.d.id === m.id);
  if (!item) return msgUnknown();
  const { attempts, d, full } = item,
    o = m.settings;
  const start = Date.parse(m.startedAt),
    end = Date.parse(m.endedAt);
  let warning =
    ![start, end].every(Number.isFinite) ||
    end < start ||
    end - start > (d.total + 60) * 1000 ||
    (d.expires && start > Date.parse(d.expires)) ||
    ["title", "label", "company", "expires"].some((k) => d[k] !== m[k]) ||
    ["prep", "answer", "total"].some((k) => d[k] !== o?.[k]) ||
    o?.retakes !== 0 ||
    m.answers.length !== full.length ||
    (m.status === "het-gio" && end - start < d.total * 1000 - 1000) ||
    m.events[0]?.type !== "bat-dau" ||
    m.events.at(-1)?.type !==
      (m.status === "hoan-thanh" ? "ket-thuc" : m.status) ||
    m.events.some(
      (e) =>
        !(Date.parse(e.t) >= start && Date.parse(e.t) <= end + 1000) ||
        (e.type === "roi-man-hinh" &&
          !(e.seconds >= 0 && e.seconds <= hiddenLimit / 1000)),
    );
  const videos = [];
  let last = start;
  for (const [i, a] of m.answers.entries()) {
    if (a.n !== i + 1 || a.question !== full[i]?.question) warning = true;
    if (!a.file) {
      if (m.status === "hoan-thanh") warning = true;
      continue;
    }
    const from = Date.parse(a.startedAt),
      to = Date.parse(a.endedAt);
    if (!(
      from >= last &&
      to >= from &&
      to <= end &&
      Number.isFinite(a.seconds) &&
      a.seconds >= 0 &&
      a.seconds <= d.answer + 3 &&
      Math.abs(to - from - a.seconds * 1000) < 1000
    ))
      warning = true;
    last = to;
    if (
      ![".webm", ".mp4"].some((e) => a.file === "cau-" + pad(i + 1) + e) ||
      !data[a.file]
    ) {
      warning = true;
      continue;
    }
    const blob = (videos[i] = new Blob([data[a.file]], {
      type: a.file.endsWith("mp4") ? "video/mp4" : "video/webm",
    }));
    if ((await sha256(blob)) !== a.sha256) warning = true;
  }
  let attempt = attempts.find((a) => a.attempt === m.attempt);
  if (!attempt) {
    attempt = {
      attempt: m.attempt,
      status: m.status,
      startedAt: m.startedAt,
      grades: [],
    };
    attempts.push(attempt);
    storage("exams", list);
  } else if (attempt.startedAt !== m.startedAt || attempt.status !== m.status)
    warning = true;
  state = { input: {}, report: true, video: true };
  page(d.title + " · " + d.label);
  if (attempts.length > 1)
    add(
      "p",
      "Đây là lượt làm thứ " +
        (attempts.indexOf(attempt) + 1) +
        " của bài này. Các lượt bắt đầu lúc " +
        attempts.map((a) => localTime(a.startedAt)).join(" / "),
      "score alert",
    );
  const alarm = add("div", "");
  function warn() {
    alarm.className = "danger";
    alarm.textContent = "Bài nộp có dấu hiệu bị chỉnh sửa";
  }
  if (warning) warn();
  const away = m.events.filter((e) => e.type === "roi-man-hinh");
  add(
    "p",
    "Bắt đầu " +
      localTime(start) +
      ", kết thúc " +
      localTime(end) +
      ", rời màn hình " +
      away.length +
      " lần (" +
      Math.round(away.reduce((v, e) => v + Number(e.seconds), 0)) +
      " giây).",
  );
  if (m.status === "het-gio") add("p", "Hết giờ · Chấm phần đã trả lời.");
  if (m.status === "bi-ngat" || attempt.status === "bi-ngat") {
    add("p", "Lượt làm đã hủy, không chấm", "danger");
    button(
      panel,
      "Tạo bài mới cho ứng viên này",
      () => createExam(full, d),
      "yellow",
    );
    return;
  }
  add(
    "small",
    "Nếu video không phát, mở bằng Chrome trên máy tính. Điểm và ghi chú tự lưu ở Lịch sử.",
  );
  exportsRow();
  full.forEach((q, i) => {
    const box = add("article", "");
    add("h3", i + 1 + ". " + q.question, "", box);
    if (!videos[i]) return add("p", "Không có video câu này.", "", box);
    const grid = add("div", "", "stage", box),
      info = add("div", "", "", grid);
    add("p", "Dấu hiệu tốt · " + q.good, "", info);
    add("p", "Đáng lo · " + q.risk, "", info);
    const video = player(grid, videos[i]);
    video.ondurationchange = () => {
      if (Number.isFinite(video.duration) && video.duration > d.answer + 3)
        warn();
    };
    const g = attempt.grades[i] || { score: "", note: "" };
    const score = add("select", "", "", add("label", "Điểm", "", info));
    for (const n of ["", 1, 2, 3, 4, 5])
      score.add(new Option(n || "Chưa chấm", n, false, String(n) === g.score));
    const note = add("textarea", "", "", add("label", "Ghi chú", "", info));
    note.value = g.note;
    const saved = add("p", "", "", info);
    function render() {
      saved.textContent = "Điểm " + (score.value || "–") + "/5 · " + note.value;
    }
    score.onchange = note.oninput = () => {
      render();
      const fresh = exams(),
        row = fresh
          .find((x) => x.d.id === d.id)
          ?.attempts.find((a) => a.attempt === m.attempt);
      if (!row) return fullWarning();
      row.grades[i] = { score: score.value, note: note.value };
      storage("exams", fresh);
    };
    render();
  });
}
function msgUnknown() {
  page("Không tìm thấy mã bài trong Lịch sử HR");
  add(
    "p",
    "Hãy mở trên trình duyệt đã tạo đề để đối chiếu tiêu chí và mã lượt làm.",
    "danger",
  );
}
