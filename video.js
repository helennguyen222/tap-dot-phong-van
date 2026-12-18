"use strict";
const pagesUrl = "https://helennguyen222.github.io/tap-dot-phong-van/";
let stream,
  meterContext,
  testClip,
  wake,
  epoch = 0,
  urls = [];
function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  meterContext?.close();
  meterContext = null;
}
function leaveVideo() {
  epoch++;
  testClip?.stop();
  testClip = null;
  stopCamera();
  silence();
  wake?.release();
  wake = null;
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
  document.body.classList.remove("session");
}
window.addEventListener("pagehide", leaveVideo);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
function objectUrl(blob) {
  const u = URL.createObjectURL(blob);
  urls.push(u);
  return u;
}
function download(blob, name) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function player(parent, blob) {
  const el = add("video", "", "", parent);
  el.playsInline = true;
  if (blob) {
    el.controls = true;
    el.src = objectUrl(blob);
  } else {
    el.autoplay = true;
    el.muted = true;
    el.className = "mirror";
    el.srcObject = stream;
  }
  return el;
}
function capture(audio = false) {
  const type = (
    audio
      ? ["audio/webm;codecs=opus", "audio/mp4"]
      : [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
          "video/mp4",
        ]
  ).find((t) => MediaRecorder.isTypeSupported(t));
  const recorder = new MediaRecorder(
    audio ? new MediaStream(stream.getAudioTracks()) : stream,
    {
      ...(type ? { mimeType: type } : {}),
      ...(audio
        ? { audioBitsPerSecond: 96000 }
        : { videoBitsPerSecond: 900000 }),
    },
  );
  const chunks = [];
  let failed = false;
  const result = new Promise((resolve) => {
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onerror = () => {
      failed = true;
      resolve(null);
    };
    recorder.onstop = () =>
      resolve(
        !failed && chunks.length
          ? new Blob(chunks, { type: recorder.mimeType || chunks[0].type })
          : null,
      );
  });
  recorder.start(1000);
  return {
    result,
    stop() {
      if (recorder.state !== "inactive") recorder.stop();
      return result;
    },
  };
}
function ext(blob) {
  return blob.type.includes("mp4") ? ".mp4" : ".webm";
}
let localDemo = false;
$("quickVideo").onclick = () => devices(sample().slice(0, 3), null, null, true);
function devices(qs, resume = null, exam = null, demo = false) {
  localDemo = demo || !!resume?.localDemo;
  state = null;
  page("Kiểm tra camera và micro");
  add(
    "p",
    "Video chỉ được lưu trên thiết bị này. App không gửi video cho Hương hay bất kỳ ai. Bạn tự quyết định tải về và gửi cho ai.",
    "score",
  );
  if (exam)
    add(
      "p",
      "Nhà tuyển dụng gửi link này cho bạn. Hãy hỏi họ video sẽ được dùng và giữ trong bao lâu trước khi gửi.",
    );
  const hint = add("p", "");
  const fallback = button(panel, "Luyện bằng chữ", () => {
    home();
    role(true);
  });
  function error(s) {
    hint.className = "danger";
    hint.textContent = s;
    fallback.hidden = !!exam;
  }
  fallback.hidden = true;
  if (location.protocol === "file:" || !isSecureContext) {
    error("Camera cần HTTPS hoặc localhost. Hãy mở trang trực tuyến.");
    add("a", "Mở Tập dợt phỏng vấn").href = pagesUrl;
    return;
  }
  if (
    /zalo|fbav|fban|messenger|tiktok|bytedance|instagram/i.test(
      navigator.userAgent,
    )
  )
    error(
      "Trình duyệt trong ứng dụng có thể chặn camera. Chọn Mở bằng Safari/Chrome.",
    );
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    return error(
      "Không hỗ trợ camera hoặc quay video. Mở bằng Safari/Chrome mới nhất.",
    );
  const open = button(panel, "Bật camera và micro", () => connect(), "yellow");
  const box = add("div", "");
  async function connect(id) {
    stopCamera();
    box.replaceChildren();
    open.disabled = true;
    const token = ++epoch;
    try {
      const small = matchMedia("(max-width:700px)").matches;
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: small ? 640 : 1280, max: 1280 },
          height: { ideal: small ? 480 : 720, max: 720 },
          ...(id ? { deviceId: { exact: id } } : { facingMode: "user" }),
        },
        audio: true,
      });
      if (token !== epoch) return media.getTracks().forEach((t) => t.stop());
      stream = media;
      open.hidden = true;
      hint.textContent = "";
      hint.className = "";
      fallback.hidden = true;
      player(box);
      const meter = add("meter", "", "", box);
      meter.setAttribute("aria-label", "Âm lượng micro");
      try {
        const ctx = (meterContext = new (
            window.AudioContext || window.webkitAudioContext
          )()),
          node = ctx.createAnalyser(),
          buf = new Uint8Array(512);
        ctx.createMediaStreamSource(media).connect(node);
        ctx.resume();
        function level() {
          if (token !== epoch || !meter.isConnected) return;
          node.getByteTimeDomainData(buf);
          meter.value = Math.max(...buf.map((x) => Math.abs(x - 128))) / 64;
          requestAnimationFrame(level);
        }
        level();
      } catch {
        meter.remove();
      }
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(
        (d) => d.kind === "videoinput",
      );
      if (token !== epoch) return;
      const select = add("select", "", "", box);
      select.setAttribute("aria-label", "Camera");
      select.hidden = cams.length < 2;
      cams.forEach((d, i) =>
        select.add(
          new Option(
            d.label || "Camera " + (i + 1),
            d.deviceId,
            false,
            d.deviceId === media.getVideoTracks()[0].getSettings().deviceId,
          ),
        ),
      );
      select.onchange = () => connect(select.value);
      add(
        "p",
        "Câu thử không tính điểm · Hãy giới thiệu ngắn về bạn.",
        "",
        box,
      );
      button(box, "Thử giọng đọc", () => speak("Hãy giới thiệu ngắn về bạn."));
      const trial = button(box, "Quay thử 10 giây", async () => {
        if (testClip) return testClip.stop();
        try {
          const clip = (testClip = capture());
          select.disabled = true;
          trial.textContent = "Dừng quay thử";
          const timer = setTimeout(() => clip.stop(), 10000);
          const blob = await clip.result;
          clearTimeout(timer);
          if (token !== epoch) return;
          testClip = null;
          select.disabled = false;
          trial.textContent = "Quay thử 10 giây";
          if (!blob) throw Error();
          review.replaceChildren();
          player(review, blob);
          button(review, "Tải bản thử", () =>
            download(blob, "thu" + ext(blob)),
          );
        } catch {
          error("Không quay được. Kiểm tra camera và micro.");
        }
      });
      const review = add("div", "", "", box);
      if (
        resume ||
        (await spaceForSession().catch(() => {
          full();
          return true;
        }))
      )
        exam ? readyExam(box, exam) : setup(box, qs, resume);
    } catch (e) {
      if (token !== epoch) return;
      stopCamera();
      open.hidden = false;
      error(
        e.name === "NotAllowedError"
          ? "Hãy mở quyền trang web cạnh thanh địa chỉ, cho phép camera và micro rồi thử lại."
          : "Không tìm thấy hoặc không mở được camera và micro. Hãy đóng ứng dụng khác đang dùng thiết bị.",
      );
    } finally {
      open.disabled = false;
    }
  }
}
function field(parent, label, value, type = "number", min = 0, max = 3600) {
  const el = add("input", "", "", add("label", label, "", parent));
  el.type = type;
  el.value = value;
  if (type === "number") {
    el.min = min;
    el.max = max;
    el.required = true;
  }
  return el;
}
function times(parent, opt) {
  const row = add("div", "", "fields", parent);
  const prep = field(row, "Chuẩn bị (giây)", opt.prep),
    answer = field(row, "Trả lời (giây)", opt.answer, "number", 1),
    total = field(
      row,
      "Tổng (phút) · 0 để tắt",
      opt.total / 60,
      "number",
      0,
      1440,
    );
  return { prep, answer, total };
}
let voiceName = "";
function setup(box, qs, resume) {
  const opt = storage("video-settings") || {
    prep: 30,
    answer: 120,
    total: 0,
    retakes: 1,
  };
  add("h3", qs.length + " câu · Cài đặt buổi luyện", "", box);
  const form = add("form", "", "", box);
  const { prep, answer, total } = times(form, opt);
  const retakes = add(
    "select",
    "",
    "",
    add("label", "Số lần quay lại mỗi câu", "", form),
  );
  for (const n of [0, 1, 2, 3, -1])
    retakes.add(
      new Option(n < 0 ? "Không giới hạn" : n, n, false, n === opt.retakes),
    );
  form.hidden = !!resume;
  if (resume)
    add(
      "p",
      "Tiếp tục từ câu " +
        (resume.answers.length + 1) +
        " · Giữ nguyên cài đặt ban đầu.",
      "score",
      box,
    );
  if (auth.voice && !localDemo)
    add(
      "p",
      "Giọng Gemini đang bật. Nội dung câu hỏi sẽ được gửi đến Google. Đổi giọng trong Cài đặt.",
      "score",
      box,
    );
  const voices = add("select", "", "", add("label", "Giọng đọc", "", box));
  voiceName = opt.voice || "";
  function list() {
    if (!voices.isConnected)
      return window.speechSynthesis?.removeEventListener("voiceschanged", list);
    voices.replaceChildren(new Option("Tự chọn tiếng Việt", ""));
    for (const v of window.speechSynthesis?.getVoices() || [])
      if (/^vi/i.test(v.lang))
        voices.add(new Option(v.name, v.name, false, v.name === voiceName));
  }
  list();
  window.speechSynthesis?.addEventListener("voiceschanged", list);
  voices.onchange = () => (voiceName = voices.value);
  button(
    box,
    "Tôi đã sẵn sàng, bắt đầu",
    () => {
      if (testClip) return msg("Hãy dừng quay thử trước.");
      if (!form.reportValidity()) return;
      if (!stream || stream.getTracks().some((t) => t.readyState !== "live"))
        return msg("Hãy mở lại camera và micro.");
      const settings = {
        prep: +prep.value,
        answer: +answer.value,
        total: 60 * total.value,
        retakes: +retakes.value,
        voice: voiceName,
      };
      if (!resume) storage("video-settings", settings);
      begin(
        resume || {
          mode: "tu-luyen",
          v: 1,
          title: "Tự luyện",
          localDemo,
          id: uid(),
          qs,
          settings,
          startedAt: stamp(),
          status: "dang-lam",
          answers: [],
          events: [],
        },
      );
    },
    "yellow",
  );
}
function machineSpeak(text, done = () => {}) {
  const synth = window.speechSynthesis,
    all = synth?.getVoices().filter((v) => /^vi/i.test(v.lang)) || [];
  const voice = all.find((v) => v.name === voiceName) || all[0];
  if (!voice) {
    msg("Máy này chưa có giọng đọc tiếng Việt, bạn đọc câu hỏi trên màn hình");
    done();
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = "vi-VN";
  let timer = setTimeout(finish, 45000);
  function finish() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
      done();
    }
  }
  u.onend = u.onerror = finish;
  synth.cancel();
  synth.speak(u);
}
$("videoStart").onclick = () => {
  const qs = val("custom")
    .split(/\n/)
    .map((q) => q.trim())
    .filter(Boolean);
  if (!qs.length) return start(false, "video");
  if (qs.length > 15 || qs.some((q) => q.length > 400))
    return msg("Tối đa 15 câu, mỗi câu tối đa 400 ký tự.");
  devices(qs.map((question) => ({ question })));
};
$("demoVideo").onclick = () => devices(sample());
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
const stamp = () => new Date().toISOString();
const pad = (n) => String(n).padStart(2, "0");
const clock = (n) => pad(Math.floor(n / 60)) + ":" + pad(n % 60);
let session = null;
async function stayAwake() {
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (session) wake = lock;
    else lock.release();
  } catch {}
}
function begin(s) {
  session = s;
  if (!s.events.length) eventAt(s, "bat-dau");
  persist(s);
  document.body.classList.add("session");
  stayAwake();
  const { settings: o, answers, qs } = s,
    hr = s.mode === "bai-hr";
  let phase,
    index = answers.length,
    deadline,
    remaining,
    recorders,
    current,
    clip,
    serial = 0,
    ending = false;
  const end = o.total ? Date.parse(s.startedAt) + 1000 * o.total : Infinity;
  panel.replaceChildren();
  scrollTo(0, 0);
  const bar = add("div", "", "row"),
    position = add("b", "", "", bar),
    total = add("span", "", "clock", bar);
  const grid = add("div", "", "stage"),
    left = add("div", "", "", grid),
    right = add("div", "", "", grid);
  const question = add("h2", "", "", left),
    counter = add("p", "", "clock", left),
    actions = add("div", "", "row", left);
  const unwatch = hr ? watchExam(s, finish) : () => {};
  const timer = setInterval(tick, 100);
  function tick() {
    if (ending) return;
    if (o.total) {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      total.textContent = "Cả buổi · " + clock(n);
      total.className = "clock" + (n <= 120 ? " danger" : "");
      if (!n) return finish("het-gio");
    }
    if (phase !== "chuan-bi" && phase !== "dang-quay") return;
    const n = Math.max(0, Math.ceil((deadline - performance.now()) / 1000)),
      live = phase === "dang-quay";
    counter.className = "clock" + (live && n <= 15 ? " danger" : "");
    counter.textContent = (live ? "🔴 Đang quay · " : "Chuẩn bị · ") + clock(n);
    if (!n) live ? stop() : record();
  }
  function next() {
    if (Date.now() >= end) return finish("het-gio");
    if (index === qs.length) return finish("hoan-thanh");
    remaining = o.retakes;
    ask();
  }
  function ask() {
    if (ending) return;
    const seq = ++serial;
    phase = "doc-cau-hoi";
    current = clip = null;
    position.textContent = "Câu " + (index + 1) + "/" + qs.length;
    question.textContent = qs[index].question;
    const previous = right.querySelector("video")?.src;
    if (previous) {
      URL.revokeObjectURL(previous);
      urls = urls.filter((u) => u !== previous);
    }
    right.replaceChildren();
    player(right);
    actions.replaceChildren();
    counter.className = "clock";
    counter.textContent = "Đang đọc câu hỏi…";
    button(actions, "Trả lời luôn", record, "yellow");
    speak(question.textContent, () => {
      if (seq !== serial || phase !== "doc-cau-hoi" || ending) return;
      phase = "chuan-bi";
      deadline = performance.now() + 1000 * o.prep;
      button(actions, "Nghe lại", () => speak(question.textContent));
      tick();
    });
  }
  function record() {
    if (ending || !["doc-cau-hoi", "chuan-bi"].includes(phase)) return;
    if (Date.now() >= end) return finish("het-gio");
    if (document.hidden && !hr) return pausePractice();
    phase = "dang-quay";
    silence();
    const start = performance.now();
    deadline = start + 1000 * o.answer;
    current = {
      n: index + 1,
      question: question.textContent,
      startedAt: stamp(),
      takes: (s.takes || 0) + 1,
    };
    s.takes = current.takes;
    try {
      recorders = [capture()];
      recorders.push(capture(true));
      for (const r of recorders)
        r.result.then((blob) => {
          if (!blob && recorders?.includes(r)) lost();
        });
    } catch {
      return lost();
    }
    actions.replaceChildren();
    button(actions, "Xong", stop, "yellow");
    tick();
  }
  let stopping;
  function stop() {
    if (phase !== "dang-quay") return stopping;
    phase = "saving";
    actions.replaceChildren();
    counter.textContent = "Đang lưu…";
    current.endedAt = stamp();
    current.seconds = Math.max(
      0,
      (Date.parse(current.endedAt) - Date.parse(current.startedAt)) / 1000,
    );
    const rec = recorders;
    recorders = null;
    stopping = Promise.all(rec.map((r) => r.stop())).then(([video, audio]) => {
      if (!video || !audio) {
        current = null;
        if (!ending) lost();
        return;
      }
      clip = { video, audio };
      current.file = "cau-" + pad(index + 1) + ext(video);
      current.mime = video.type;
      if (ending) return;
      if (hr) accept();
      phase = "xem-lai";
      right.replaceChildren();
      player(right, video);
      counter.className = "clock";
      counter.textContent = "Xem lại · " + clock(Math.ceil(current.seconds));
      button(
        actions,
        hr ? "Câu tiếp" : "Dùng bài này",
        async () => {
          if (ending || phase !== "xem-lai") return;
          phase = "accept";
          actions.replaceChildren();
          await accept();
          if (!ending) next();
        },
        "yellow",
      );
      if (!hr && remaining !== 0)
        button(
          actions,
          remaining < 0 ? "Quay lại" : "Quay lại (còn " + remaining + " lần)",
          () => {
            remaining--;
            ask();
          },
        );
    });
    return stopping;
  }
  let writing = Promise.resolve();
  async function accept() {
    if (!clip) return writing;
    const data = clip;
    clip = null;
    answers.push(current);
    index++;
    s.takes = 0;
    const answer = current;
    writing = (async () => {
      answer.sha256 = await sha256(data.video);
      await persist(s, data, answer);
    })();
    return writing;
  }
  async function finish(status) {
    if (ending) return;
    ending = true;
    unwatch();
    silence();
    if (hr && status === "bi-ngat") lockAttempt(s, status);
    clearInterval(timer);
    serial++;
    if (phase === "dang-quay" || phase === "saving") await stop();
    await accept();
    s.status = status;
    s.endedAt = stamp();
    eventAt(
      s,
      status === "het-gio"
        ? "het-gio"
        : status === "bi-ngat"
          ? "bi-ngat"
          : "ket-thuc",
    );
    if (hr) await lockAttempt(s, status);
    while (answers.length < qs.length) {
      const i = answers.length;
      answers.push({
        n: i + 1,
        question: qs[i].question,
        file: "",
        seconds: 0,
        note: status === "het-gio" ? "Hết giờ, không trả lời" : "Bị ngắt",
      });
    }
    document.removeEventListener("visibilitychange", visibility);
    await persist(s);
    session = null;
    summary(s);
  }
  function lost() {
    if (ending) return;
    recorders?.forEach((r) => r.stop());
    recorders = null;
    finish("bi-ngat");
  }
  for (const t of stream.getTracks()) t.onended = lost;
  function pausePractice() {
    phase = "pause";
    actions.replaceChildren();
    counter.textContent = "Bạn đã rời màn hình, câu này cần quay lại";
    button(actions, "Tiếp tục", ask, "yellow");
  }
  function visibility() {
    if (session !== s) return;
    if (!document.hidden && (!wake || wake.released)) stayAwake();
    if (document.hidden && !hr && phase === "dang-quay") {
      const rec = recorders;
      recorders = null;
      rec.forEach((r) => r.stop());
      pausePractice();
    }
  }
  document.addEventListener("visibilitychange", visibility);
  next();
  tick();
}
async function summary(s) {
  page(
    s.status === "het-gio"
      ? "Hết giờ"
      : s.status === "bi-ngat"
        ? "Bị ngắt"
        : "Xem lại buổi phỏng vấn",
  );
  const parent = panel;
  if (s.mode === "bai-hr") submissionNotice(s);
  button(
    parent,
    s.status === "bi-ngat"
      ? "Tải biên bản bị ngắt (.zip)"
      : "Tải tất cả (.zip)",
    () => run(() => archive(s)),
    "yellow",
  );
  const usage = add("small", "");
  navigator.storage
    ?.estimate?.()
    .then(
      (x) =>
        (usage.textContent =
          " Đã dùng " +
          Math.ceil(x.usage / 1048576) +
          " MB trên trình duyệt này."),
    )
    .catch(() => {});
  button(parent, "Xóa các video trên máy này", async () => {
    if (confirm("Xóa video của buổi này trên thiết bị?")) {
      await removeSession(s);
      home();
    }
  });
  for (const a of s.answers) {
    const row = add("article", "", "", parent);
    add("h3", a.n + ". " + a.question, "", row);
    if (!a.file) {
      add("p", a.note, "", row);
      continue;
    }
    const data = await readClip(s, a.n);
    if (!parent.isConnected) return;
    if (!data) {
      add("p", "Video không còn trên thiết bị.", "", row);
      continue;
    }
    player(row, data.video);
    row.dataset.answer = a.n;
    button(row, "Tải " + a.file + " · " + clock(Math.ceil(a.seconds)), () =>
      download(data.video, a.file),
    );
  }
  if (s.mode === "tu-luyen" && !s.localDemo) offerGrade(s, parent);
}
resumePractice();
