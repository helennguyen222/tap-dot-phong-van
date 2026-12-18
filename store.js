"use strict";
let dbPromise;
function database() {
  if (!dbPromise)
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open("tapdot-video", 1);
      req.onupgradeneeded = () => {
        for (const name of ["sessions", "clips", "attempts", "tts"])
          req.result.createObjectStore(name);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  return dbPromise;
}
async function transaction(names, fn, mode = "readwrite") {
  const db = await database();
  return new Promise((resolve, reject) => {
    const t = db.transaction(names, mode);
    t.onabort = () => reject(t.error);
    const req = fn((name) => t.objectStore(name));
    t.oncomplete = () => resolve(req?.result);
  });
}
const get = (name, key) =>
  transaction(
    [name],
    (db) => (key === undefined ? db(name).getAll() : db(name).get(key)),
    "readonly",
  );
const put = (name, key, value) =>
  transaction([name], (db) => db(name).put(value, key));
const clipKey = (s, n) => s.id + ":" + n;
const temporary = new Map();
const readClip = (s, n) =>
  temporary.get(clipKey(s, n)) || get("clips", clipKey(s, n));
function full() {
  $("warn").textContent =
    "Bộ nhớ đầy hoặc bị khóa. Hãy tải từng video về ngay trước khi đóng trang.";
}
async function persist(s, data, a) {
  try {
    await transaction(["clips", "sessions"], (db) => {
      if (data) db("clips").put(data, clipKey(s, a.n));
      db("sessions").put(s, s.id);
    });
  } catch {
    full();
    if (data) temporary.set(clipKey(s, a.n), data);
  }
}
async function clearVideos() {
  for (const key of Object.keys(localStorage))
    if (key.startsWith(prefix)) localStorage.removeItem(key);
  const names = ["sessions", "clips", "tts", "attempts"];
  try {
    await transaction(names, (db) => names.forEach((k) => db(k).clear()));
  } catch {
    err(
      "Không thể xóa dữ liệu video. Hãy xóa dữ liệu trang trong trình duyệt.",
    );
    throw Error();
  }
}
async function removeSession(s) {
  await transaction(["sessions", "clips"], (db) => {
    db("sessions").delete(s.id);
    s.qs.forEach((_, i) => {
      const k = clipKey(s, i + 1);
      temporary.delete(k);
      db("clips").delete(k);
    });
  });
}
async function videoHistory(parent) {
  const box = add("div", "", "", parent);
  try {
    const list = await get("sessions");
    if (!list.length) return;
    add("h3", "Video trên thiết bị", "", box);
    list
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .forEach((s) => {
        const row = add("div", "", "row", box);
        button(
          row,
          (s.label || "Tự luyện") +
            " · " +
            new Date(s.startedAt).toLocaleString("vi-VN"),
          () => openSession(s),
        );
        button(row, "Xóa", async () => {
          if (confirm("Đã tải video cần giữ? Xóa buổi này?")) {
            await removeSession(s);
            row.remove();
          }
        });
      });
  } catch {
    full();
  }
}
function openSession(s) {
  if (s.mode === "bai-hr") return loadExam(s);
  if (s.status === "dang-lam") devices(s.qs, s);
  else summary(s);
}
async function resumePractice() {
  if (location.hash) return;
  try {
    const list = await get("sessions");
    for (const s of list)
      if (s.mode === "tu-luyen" && s.status === "dang-lam") {
        if (confirm("Bạn có buổi phỏng vấn chưa xong, làm tiếp?"))
          return openSession(s);
        if (confirm("Bỏ buổi tự luyện và xóa các video đã quay?"))
          await removeSession(s);
      }
  } catch {
    full();
  }
}
async function spaceForSession() {
  const list = await get("sessions");
  if (list.length < 3) return true;
  const old = list.sort((a, b) => a.startedAt.localeCompare(b.startedAt))[0];
  if (
    !confirm(
      "Đã có 3 buổi. Hãy tải bản cần giữ trong Lịch sử trước. Xóa buổi cũ nhất (" +
        new Date(old.startedAt).toLocaleString("vi-VN") +
        ") để tiếp tục?",
    )
  )
    return false;
  await removeSession(old);
  return true;
}
async function sha256(blob) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
  );
  return Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
}
async function archive(s) {
  const pieces = [],
    zip = new fflate.Zip((err, data) => {
      if (err) throw err;
      pieces.push(data);
    });
  function file(name) {
    const entry = new fflate.ZipPassThrough(name);
    zip.add(entry);
    return entry;
  }
  const { qs, ...manifest } = s;
  file("manifest.json").push(
    fflate.strToU8(JSON.stringify(manifest, null, 2)),
    true,
  );
  file("cau-hoi.md").push(
    fflate.strToU8(
      qs
        .map((q, i) => i + 1 + ". " + q.question.replace(/</g, "&lt;"))
        .join("\n\n"),
    ),
    true,
  );
  for (const a of s.answers)
    if (a.file) {
      const data = await readClip(s, a.n);
      if (!data) throw Error("Video đã bị xóa trên thiết bị.");
      const entry = file(a.file),
        blob = data.video,
        size = 1024 * 1024;
      for (let pos = 0; pos < blob.size; pos += size)
        entry.push(
          new Uint8Array(await blob.slice(pos, pos + size).arrayBuffer()),
          pos + size >= blob.size,
        );
    }
  zip.end();
  const date = s.startedAt.slice(0, 10).replaceAll("-", "");
  const name =
    s.mode === "tu-luyen"
      ? "tu-luyen"
      : (s.status === "bi-ngat" ? "bien-ban-bi-ngat-" : "bai-nop-") + s.label;
  download(
    new Blob(pieces, { type: "application/zip" }),
    name + "-" + date + ".zip",
  );
}
