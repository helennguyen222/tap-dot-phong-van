"use strict";
function ttsOptions() {
  const select = $("tts");
  select.parentElement.hidden = !auth.tts?.length;
  select.replaceChildren(new Option("Giọng trên máy", ""));
  for (const n of auth.tts || [])
    select.add(
      new Option("Giọng Gemini · " + n.slice(7), n, false, n === auth.voice),
    );
  select.onchange = () => {
    auth.voice = select.value;
    storage("auth", auth);
  };
}
ttsOptions();
function wav(raw) {
  const pcm = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
  if (String.fromCharCode(...pcm.slice(0, 4)) === "RIFF")
    return new Blob([pcm], { type: "audio/wav" });
  const buf = new ArrayBuffer(44),
    view = new DataView(buf);
  new Uint8Array(buf).set(
    new TextEncoder().encode("RIFF    WAVEfmt                 data        "),
  );
  for (const [offset, n] of [
    [4, pcm.length + 36],
    [16, 16],
    [24, 24000],
    [28, 48000],
    [40, pcm.length],
  ])
    view.setUint32(offset, n, true);
  for (const [offset, n] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    view.setUint16(offset, n, true);
  return new Blob([buf, pcm], { type: "audio/wav" });
}
let speaking = 0,
  sound;
function silence() {
  speaking++;
  sound?.pause();
  sound = null;
  window.speechSynthesis?.cancel();
}
async function speak(text, done = () => {}) {
  silence();
  const token = speaking,
    voice = auth.voice;
  if (
    localDemo ||
    !voice ||
    session?.mode === "bai-hr" ||
    location.hash.startsWith("#de=")
  )
    return machineSpeak(text, done);
  const key = JSON.stringify([voice, text]);
  try {
    let blob = await get("tts", key);
    if (!blob) {
      const response = await request(
        voice + ":generateContent",
        auth.key,
        {
          contents: [
            {
              role: "user",
              parts: [
                {
                  text:
                    "Đọc rõ bằng tiếng Việt, chỉ đọc nguyên văn câu sau. " +
                    text,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } },
            },
          },
        },
        10000,
      );
      blob = wav(response.candidates[0].content.parts[0].inlineData.data);
      await put("tts", key, blob).catch(() => {});
    }
    if (token !== speaking) return;
    sound = new Audio(objectUrl(blob));
    sound.onended = () => {
      if (token === speaking) done();
    };
    await sound.play();
  } catch {
    if (token === speaking) machineSpeak(text, done);
  }
}
async function mediaPart(blob) {
  const mimeType = blob.type.split(";")[0];
  if (blob.size < 15 * 1024 * 1024) {
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return { inlineData: { mimeType, data } };
  }
  const host = "https://generativelanguage.googleapis.com";
  const init = await fetch(host + "/upload/v1beta/files", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(30000),
    headers: {
      "x-goog-api-key": auth.key,
      "X-Goog-Upload-Protocol": "resumable",
      "X-Goog-Upload-Command": "start",
      "X-Goog-Upload-Header-Content-Length": blob.size,
      "X-Goog-Upload-Header-Content-Type": mimeType,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ file: { display_name: "answer" } }),
  });
  const url = init.headers.get("x-goog-upload-url");
  if (!init.ok || !url || new URL(url).origin !== host)
    throw Error("Google không mở được phiên tải tệp.");
  const response = await fetch(url, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(180000),
    headers: {
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body: blob,
  });
  if (!response.ok) throw Error("Không tải được tệp lên Google.");
  let { file } = await response.json();
  for (let i = 0; i < 45 && file.state === "PROCESSING"; i++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    file = await request(file.name, auth.key);
  }
  if (file.state !== "ACTIVE") throw Error("Google chưa xử lý được tệp.");
  return { fileData: { mimeType, fileUri: file.uri } };
}
function offerGrade(s, parent) {
  const recorded = s.answers.filter((a) => a.file);
  if (!recorded.length) return;
  const box = add("div", "", "", parent);
  add("h3", "Nhận xét bằng Gemini", "", box);
  add(
    "p",
    recorded.length +
      " câu + 1 báo cáo = " +
      (recorded.length + 1) +
      " yêu cầu dự kiến. Thử lại, tải tệp lớn hoặc đổi sang video nếu Google từ chối âm thanh có thể dùng thêm yêu cầu.",
    "",
    box,
  );
  const consent = field(
    box,
    "Tôi đồng ý gửi âm thanh/video câu trả lời tới Google bằng key của tôi. Gói miễn phí có thể được Google dùng để cải thiện mô hình.",
    "",
    "checkbox",
  );
  const terms = add("a", "Điều khoản Gemini ↗", "", box);
  terms.href = "https://ai.google.dev/gemini-api/terms";
  terms.target = "_blank";
  terms.rel = "noopener noreferrer";
  const output = add("div", "", "", parent);
  const go = button(
    box,
    "Nhờ AI nhận xét",
    () => {
      if (!consent.checked) return;
      if (!auth.key) return $("settings").click();
      run(async () => {
        const answers = [],
          md = [];
        for (const a of recorded) {
          if (!consent.checked) throw Error("Đã dừng gửi.");
          msg("Đang nhận xét câu " + a.n + "…");
          const data = await readClip(s, a.n);
          if (!data) throw Error("Video đã bị xóa.");
          const { question, good, risk } = s.qs[a.n - 1],
            criteria = { question, good, risk };
          let grade;
          try {
            grade = await ai(
              "video-grade",
              criteria,
              await mediaPart(data.audio),
            );
          } catch (e) {
            if (![400, 415].includes(e.status) || !consent.checked) throw e;
            grade = await ai(
              "video-grade",
              criteria,
              await mediaPart(data.video),
            );
          }
          answers.push({ n: a.n, question, ...grade });
          const row = parent.querySelector('[data-answer="' + a.n + '"]');
          row.querySelector(".score")?.remove();
          const card = add("div", "", "score", row);
          const lines = [
            a.n + ". " + question,
            "Bản chép lời · " + grade.transcript,
            grade.score + "/5 · " + grade.feedback,
            "Gợi ý · " + grade.tip,
          ];
          lines.slice(1).forEach((line) => add("p", line, "", card));
          md.push(...lines);
        }
        if (!consent.checked) throw Error("Đã dừng gửi.");
        const r = await ai("report", { answers });
        output.replaceChildren();
        add("h3", "Báo cáo tổng", "", output);
        const lines = [
          "Điểm mạnh · " + r.strengths,
          "Cần cải thiện · " + r.improve,
          ...r.tasks.map((x, i) => i + 1 + ". " + x),
        ];
        lines.forEach((line) => add("p", line, "", output));
        button(output, "Tải nhận xét (.md)", () =>
          download(
            new Blob([[...md, ...lines].join("\n\n").replace(/</g, "&lt;")], {
              type: "text/markdown",
            }),
            "nhan-xet.md",
          ),
        );
      });
    },
    "yellow",
  );
  consent.onchange = () => {
    go.disabled = !consent.checked;
    go.dataset.consent = go.disabled ? "pending" : "";
  };
  consent.onchange();
}
if (location.hash.startsWith("#de=")) routeExam();
