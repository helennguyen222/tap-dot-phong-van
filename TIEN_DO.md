# Tiến độ phỏng vấn video một chiều

Đề bài `specs/spec-astra-phong-van-video-mot-chieu-20261218.md` (bản gốc của Hương). Nhánh `video-mot-chieu`.
Lần merge trước chặng 1: 2026-12-18 10:25:05 +0700 d1317eb

| Chặng | Trạng thái | Ghi chú |
|---|---|---|
| 1 Kiểm tra thiết bị | Xong | Camera, micro và clip thử |
| 2 Luồng phỏng vấn | Chưa làm | Giọng đọc và đồng hồ |
| 3 Lưu và tải | Chưa làm | IndexedDB và ZIP |
| 4 Bài HR | Chưa làm | Khóa lượt, kiểm tra và chấm |
| 5 Gemini | Chưa làm | Chỉ dùng giả lập |
| 6 Hoàn thiện | Chưa làm | README và kiểm thử |

## Đang làm dở
Tiếp theo — Luồng từng câu trong video.js

## Chỗ kẹt đã bỏ qua
Chưa có.

## Kết quả kiểm thử lần cuối
Đạt `python3 build.py && node --check app.js && python3 tests/smoke.py` và kiểm tra cú pháp các tệp JS.

## Việc Hương cần tự kiểm
1. Thử quyền camera, âm lượng, phát và tải clip thử, tắt camera trên laptop và điện thoại.
2. Safari iPhone và Chrome Android, thử 3 câu, nghe đọc, quay lại, hết tổng giờ và mất mạng.
3. Tải lại giữa câu 2, làm tiếp, giải nén và xóa video.
4. Gửi UV01 qua Zalo, mở bằng trình duyệt ngoài, nộp, thử rời 10 giây với đề mới, kiểm tra biên bản, hai lượt khác máy và phiếu điểm.
5. Tự dùng key thật để nghe Gemini, thử mất mạng, kiểm tra đồng ý và nhận xét 2 câu.
6. Chạy demo video không key, tải ZIP, xem README và Pages.
