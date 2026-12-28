iSHRIMP AI – Gói giao diện đã cập nhật

- 4 cảm biến được bố trí 2 thẻ trên mỗi hàng (2 cột) trên máy tính và máy tính bảng.
- Trên màn hình điện thoại, các thẻ xếp 1 cột để dễ đọc.
- AI Risk vẫn nằm thành một khu vực riêng bên dưới 4 cảm biến.
- Giữ nguyên các tệp chức năng và cấu hình Firebase trong gói trước.

Cách cập nhật: thay thế các tệp index.html, style.css, script.js và firebase.js trong đúng thư mục của website GitHub Pages hiện tại.


Cập nhật hiển thị: AI Risk có mốc chuẩn 50; ngưỡng 70 vẫn là ranh giới chuyển sang mức nguy hiểm theo logic phân loại hiện có. Đơn vị cảm biến hiển thị thống nhất chữ thường: độ C, ntu, ppm, mg/l.


LƯU Ý VỀ DỮ LIỆU:
- Khi Firebase không có bản ghi hoặc không có giá trị cảm biến hợp lệ, mã đặt nhiệt độ, độ đục, TDS, DO và AI Risk về 0.
- Nếu ESP32 mất kết nối nhưng Firebase vẫn giữ bản ghi cũ, website không thể biết dữ liệu đã ngừng cập nhật chỉ bằng onValue. Muốn tự đưa về 0 khi ESP32 offline cần ESP32 gửi thêm timestamp/heartbeat và website kiểm tra thời điểm cập nhật gần nhất.


## Tích hợp iSHRIMP Hybrid AI

- Đã thêm mục **🤖 Trợ lý AI** trên thanh menu.
- Trang trợ lý nhúng ứng dụng độc lập tại `https://ishrimp-hybrid-ai.onrender.com/` bằng iframe.
- Iframe được cấp quyền `microphone` và `autoplay` để hỗ trợ nhập giọng nói và phát âm thanh trong trình duyệt, tùy theo quyền người dùng và chính sách trình duyệt.
- Hybrid AI vẫn chạy độc lập trên Render; website chính không chứa Gemini API Key.
- Không thay đổi mã Firebase, logic cảm biến, AI Risk hoặc điều khiển thiết bị.

## Cập nhật GitHub Pages

Sao lưu website hiện tại trước khi cập nhật. Thay các tệp trong gói này lên repository của website chính; các tệp chức năng được giữ nguyên nội dung từ gói nguồn, chỉ `index.html`, `script.js` và `style.css` được bổ sung phần tích hợp. Sau khi GitHub Pages triển khai xong, mở menu **Trợ lý AI** để kiểm tra.
