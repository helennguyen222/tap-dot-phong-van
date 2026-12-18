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
  window.speechSynthesis?.cancel();
  wake?.release();
  wake = null;
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
  document.body.classList.remove("session");
}
window.addEventListener("pagehide", leaveVideo);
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
function devices() {
  state = null;
  page("Kiểm tra camera và micro");
  add(
    "p",
    "Video chỉ được lưu trên thiết bị này. App không gửi video cho Hương hay bất kỳ ai. Bạn tự quyết định tải về và gửi cho ai.",
    "score",
  );
  const hint = add("p", "");
  const fallback = button(panel, "Luyện bằng chữ", () => {
    home();
    role(true);
  });
  function error(s) {
    hint.className = "danger";
    hint.textContent = s;
    fallback.hidden = false;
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
function speak(text) {
  const synth = window.speechSynthesis,
    voice = synth?.getVoices().find((v) => /^vi/i.test(v.lang));
  if (!voice)
    return msg(
      "Máy này chưa có giọng đọc tiếng Việt, bạn đọc câu hỏi trên màn hình",
    );
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = "vi-VN";
  synth.cancel();
  synth.speak(u);
}
$("videoStart").onclick = () => devices();
