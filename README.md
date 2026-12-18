# Tập dợt phỏng vấn

Ứng dụng tĩnh của Hương mê AI. [Địa chỉ dùng thử sau khi bật Pages](https://helennguyen222.github.io/tap-dot-phong-van/). Có thể mở index.html trực tiếp sau khi giải nén. Chọn **Xem demo** để xem bộ câu hỏi trưởng ca quán cà phê, rồi **Xem phỏng vấn mẫu** để xem từng lượt và báo cáo. Chọn vai ứng viên trước khi xem demo để vào thẳng hội thoại.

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

A static Vietnamese interview practice app for recruiters and candidates. Try the offline café supervisor demo or bring your own Gemini key. No backend. Users cover their own API usage. Do not enter confidential or personal information.

MIT © Nguyễn Nhật Quỳnh Hương. See LICENSE.
