# Tập dợt phỏng vấn

[**Mở Tập dợt phỏng vấn**](https://helennguyen222.github.io/tap-dot-phong-van/) · Ứng dụng tĩnh của Hương mê AI.

## Tự luyện bằng video

1. Chọn **Xem phỏng vấn video mẫu** để quay thật với ba câu về vị trí trưởng ca quán cà phê. Không cần key. Hoặc chọn **Tôi là ứng viên**, dùng bộ demo, dán tối đa 15 câu (mỗi dòng một câu, tối đa 400 ký tự), hoặc để trống và nhập JD để Gemini tạo câu hỏi.
2. Mở bằng Safari hoặc Chrome trên HTTPS hay localhost. Nếu nhận link qua Zalo, Facebook, Messenger hoặc TikTok, chọn mở bằng trình duyệt ngoài. Bản mở trực tiếp bằng file chỉ dùng cho phần chữ. Cho phép camera và micro, kiểm tra thanh âm lượng, thử giọng đọc và quay thử 10 giây. Hình xem trước lật gương. Nếu không có giọng Việt, hãy đọc câu hỏi trên màn hình.
3. Mặc định có 30 giây chuẩn bị, 120 giây trả lời và một lần quay lại. Có thể chọn 0–3 lần hoặc không giới hạn. Tổng thời gian bằng 0 nghĩa là tắt. Nếu bật, giờ vẫn chạy khi xem lại hoặc tải lại. Sau khi trang tải, có thể quay ngoại tuyến bằng câu hỏi có sẵn. Một số giọng máy cần mạng.
4. Chọn **Dùng bài này** để lưu câu vừa quay. Nếu tải lại, đồng ý làm tiếp từ câu chưa lưu. Rời màn hình trong lúc quay sẽ phải quay lại câu đó. Cuối buổi, xem và tải riêng từng video hoặc tải ZIP gồm video, `cau-hoi.md` và `manifest.json`. Không kèm bản ghi âm phụ.

Safari trên iPhone cần hỗ trợ MediaRecorder (iOS 14.3 trở lên, nên cập nhật hệ điều hành). Máy thường ghi MP4. WebM từ Chrome có thể không phát trên iPhone cũ, hãy mở bằng Chrome máy tính. Giữ màn hình sáng và tránh khóa máy. Dự trù khoảng 6–8 MB/phút, cộng âm thanh phụ và chỗ trống để tạo ZIP. Tệp lớn có thể vượt bộ nhớ điện thoại. Hãy tải từng video nếu gần đầy.

IndexedDB trên trình duyệt giữ tối đa ba buổi, hỏi trước khi xóa buổi cũ. Có thể mở lại hoặc xóa từng buổi trong **Lịch sử**. Trình duyệt có thể tự thu hồi dung lượng. Tải bản cần giữ trước khi xóa dữ liệu trang. **Cài đặt → Xóa key và dữ liệu** xóa cả video, đề, điểm, khóa lượt và bộ nhớ đệm giọng đọc tại đây.

## Nhà tuyển dụng và bài một lượt

- Chọn **Xem demo** ở vai nhà tuyển dụng hoặc tạo bộ câu hỏi từ JD. Chọn **Tạo bài phỏng vấn video**, tích câu, đặt thời gian, vị trí, mã như UV07 và hạn bắt đầu nếu cần. Mỗi ứng viên một link. Tổng mặc định cộng 3 phút rồi làm tròn lên bội số 5 phút. Tổng tối thiểu bằng tổng thời gian trả lời.
- Chỉ dùng mã, tránh họ tên và dữ liệu riêng tư. Phần sau `#de=` chứa câu hỏi và cài đặt, không có tiêu chí. Phần này không gửi đến Pages nhưng ai có link đều đọc được. Giữ nguyên toàn bộ link. Hãy báo trước mục đích sử dụng, người được xem, kênh nhận và thời gian lưu video. Nhà tuyển dụng chịu trách nhiệm tuân thủ quy định bảo vệ dữ liệu cá nhân của Việt Nam và xóa dữ liệu khi xong.
- Ứng viên có thể quay thử nhiều lần. **Tôi đã sẵn sàng, bắt đầu** khóa lượt. Xem lại được, không quay lại. Đồng hồ tổng tính cả lúc đọc và xem lại. Hết tổng giờ vẫn nộp được phần đã quay. Tải lại, đóng tab, chuyển trang, ẩn quá 5 giây liên tục, mất camera hoặc micro hay lỗi ghi làm hủy bài. Khi đó tải biên bản, báo HR tạo link mới. Phần đang quay dở có thể mất.
- Ứng viên tự tải ZIP và gửi theo kênh HR chỉ định. App không tự gửi video cho HR. Trên trình duyệt đã tạo đề, vào **Lịch sử → Mở bài nộp** và chọn ZIP gốc. Mở bằng Chrome máy tính nếu cần. Đối chiếu cảnh báo, chấm 1–5, ghi chú rồi xuất Markdown hoặc in PDF. App chỉ lưu thông tin lượt và điểm, ghi chú trên máy HR. Video được đọc tạm trong bộ nhớ. HR tự quản lý bản ZIP đã nhận.

**Giới hạn một lượt.** Không có máy chủ ghi nhận lượt. Khóa trong localStorage và IndexedDB chỉ có hiệu lực trên cùng trình duyệt và hồ sơ khi dữ liệu còn nguyên. Trình duyệt khác, ẩn danh, máy khác hoặc xóa dữ liệu có thể vượt khóa. HR chỉ thấy cảnh báo khi mở cả hai bài có cùng mã đề và khác mã lượt trên cùng trình duyệt. SHA-256, thời gian, nhật ký và đối chiếu với đề gốc hỗ trợ phát hiện bất thường. Người có kỹ thuật có thể sửa manifest, tính lại mã băm và dựng bài khác. Cần máy chủ nếu muốn thực thi chặt hơn. Trạng thái đã gửi được ghi lúc tạo link, trạng thái nộp hoặc ngắt chỉ cập nhật khi HR mở ZIP.

## Tùy chọn AI cho buổi tự luyện

Nếu key có model TTS, chọn **Giọng Gemini** trong Cài đặt để gửi văn bản câu hỏi đến Google, lưu âm thanh từng câu và dùng giọng máy khi có lỗi. Demo nhanh ba câu và bài HR dùng giọng máy. Khi xem lại buổi tự luyện thông thường, chỉ khi tích đồng ý và bấm **Nhờ AI nhận xét**, ứng dụng mới gửi âm thanh trả lời đến Google. Nếu định dạng bị từ chối, ứng dụng có thể gửi video. Tệp từ 15 MiB dùng Files API. Dự kiến một yêu cầu mỗi câu và một báo cáo, chưa kể thử lại và tải tệp. Có thể tải bản chép lời, điểm, nhận xét và gợi ý dạng Markdown.

## Phỏng vấn bằng chữ

- Nhà tuyển dụng dán JD, tạo 8–12 câu theo 4 nhóm và chấm bằng phiếu 1–5. Có thể sao chép, tải Markdown và in PDF.
- Ứng viên trả lời từng câu, nhận tối đa 2 câu đào sâu mỗi câu chính và tải báo cáo. Micro vi-VN tùy trình duyệt.
- Tìm nhanh mở Google theo tên công ty và tên miền đã chọn. App không đọc kết quả. Review do bạn tự dán và chưa được kiểm chứng.

## Kết nối Gemini

1. Vào [Google AI Studio](https://aistudio.google.com/apikey).
2. Đăng nhập Google.
3. Tạo API key trong dự án của bạn. Để tránh phí, dùng dự án Free Tier chưa bật thanh toán. [Kiểm tra gói và giá](https://ai.google.dev/gemini-api/docs/pricing).
4. Mở Cài đặt, dán key, xem lưu ý chi phí và chọn Kết nối. Có thể đổi model tại đây. Nếu trình duyệt hạn chế file cục bộ, dùng bản Pages.

Mỗi người tự chịu phí trên dự án của mình. App không xác định được gói hay đặt trần chi tiêu. Demo không gọi API. Tạo bộ câu hỏi dùng một yêu cầu sinh nội dung. Luyện thử dùng thêm một yêu cầu mỗi lượt trả lời và một yêu cầu tổng kết. JSON lỗi được thử lại một lần, có thể tốn thêm hạn mức. Hết hạn mức thì dừng. Model mặc định ưu tiên Flash văn bản theo phiên bản trong tên, có thể không phản ánh đúng ngày phát hành. Không phải mọi model đều hỗ trợ JSON có cấu trúc.

Key được gửi trong header trực tiếp tới Google, không gửi cho Hương. localStorage lưu key và 10 kết quả gần nhất, gồm đầu vào và hội thoại, dưới dạng không mã hóa. Các trang cùng origin có thể đọc dữ liệu này. Chỉ dùng bản triển khai đáng tin cậy, ưu tiên origin riêng, key riêng giới hạn Gemini API. Xóa key và dữ liệu trong Cài đặt sau khi dùng, nhất là trên máy chung. Việc xóa cục bộ không thu hồi key và không xóa dữ liệu phía Google. Micro có thể dùng dịch vụ nhận dạng của trình duyệt.

JD, thông tin công ty, review và câu trả lời được gửi tới Google để xử lý. [Điều khoản Google](https://ai.google.dev/gemini-api/terms) cho phép dùng dữ liệu miễn phí để cải thiện mô hình trong một số trường hợp. **Không nhập thông tin mật hay dữ liệu cá nhân của ứng viên thật.** Kết quả chỉ để tham khảo. Người phỏng vấn chịu trách nhiệm đánh giá.

## Fork và đưa lên Pages trong 5 bước

1. Chọn Fork trên GitHub và chọn tài khoản của bạn.
2. Tạo fork công khai, giữ nhánh main.
3. Trong Settings → Pages, chọn nguồn GitHub Actions.
4. Xem mã workflow, bật Actions cho fork rồi chọn Pages → Run workflow trên main.
5. Khi workflow thành công, mở đường dẫn trong mục Deployments → github-pages và cập nhật link ở đầu README của fork.

Workflow chỉ chạy trên repo public với runner chuẩn GitHub. Không cần secret Gemini. Xem [chi phí Actions](https://docs.github.com/en/actions/concepts/billing-and-usage).

## Chỉnh sửa và kiểm thử

Sửa prompts/*.txt hoặc demo-data/cafe.json rồi chạy `python3 build.py` để cập nhật data.js và tạo dist/index.html độc lập. Commit cả data.js để bản mở trực tiếp đồng bộ. Pages tự build lại. Các dòng mẫu lần lượt gồm câu hỏi, mục đích, dấu hiệu tốt, rủi ro, câu đào sâu, các câu trả lời, điểm, nhận xét, gợi ý.

Với Python Playwright và Chromium đã cài, chạy `python3 tests/smoke.py` sau khi build. Đặt biến môi trường CHROMIUM nếu cần chỉ đường dẫn trình duyệt. Test chặn và giả lập Gemini, gồm cả key sai và JSON lỗi.

## English

A static Vietnamese interview practice app with one-way video, text practice and recruiter scoring. Try the three-question video demo over HTTPS without a key. Use current Safari or Chrome. Older iPhones may need desktop Chrome for WebM playback. Recordings stay in IndexedDB. Candidates download and share the ZIP themselves. Optional Gemini speech and feedback use your own key and quota. Audio or video feedback requires explicit consent.

Recruiter links allow review without retakes. Leaving for more than five seconds or reloading cancels the attempt. The timer includes review. Local locks cannot prevent retries after clearing data or switching browsers or devices. Duplicate detection requires opening both submissions in the original recruiter browser. Checksums are not proof of authenticity. Recruiters must explain retention, protect submissions and delete them when done under applicable Vietnamese privacy law.

ZIP support uses [fflate 0.8.2](vendor/fflate-LICENSE) under MIT, bundled locally.

MIT © Nguyễn Nhật Quỳnh Hương. See LICENSE.
