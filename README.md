# LV03: Học liệu số “Con người và Sức khỏe”

Học liệu Khoa học lớp 4 dùng bốn video V1 đến V4. Trang giữ Bé Sói Thông Thái, phiếu in, bốn thẻ mô tả năng lực, chế độ sáng và tối, chỉnh cỡ chữ, âm báo và lưu tiến trình bằng `localStorage`.

## Cấu trúc

- `index.html`: bốn trạm, bốn bài học, phiếu phản hồi và hướng dẫn giáo viên.
- `css/style.css`: giao diện, chế độ tối, bố cục đáp ứng và bản in.
- `js/app.js`: tiến trình mở khóa, phát video theo đoạn, lưu trạng thái và thao tác học tập.
- `images/`: ảnh đầu trang, bốn poster cắt từ video, năm tư thế Bé Sói và bốn hình của thẻ năng lực.
- Checkout dùng để dựng bản xem trước có thêm `.openai/hosting.json` và `dist/`; ZIP bàn giao chỉ cần các tệp website gốc.

## Video và mốc sư phạm

Nguồn trực tiếp là `https://pub-006db1b758394b03a4626a9c44a41bfe.r2.dev/V1.mp4` đến `V4.mp4` với chữ `V` viết hoa. Mỗi đoạn dùng `<video controls playsinline preload="metadata">` và poster; trình duyệt có thể tải metadata, còn nội dung chỉ phát khi người học chọn đoạn. Thanh tua bị giới hạn trong đoạn đã xem, các video khác được tạm dừng.

| Video | Bắt đầu | Dừng phản hồi đầu | Dữ kiện mới bắt đầu | Câu hỏi giữ/điều chỉnh xuất hiện | Dừng phản hồi lần hai | Đoạn kết mở sau phản hồi | Kết thúc | Căn cứ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| V1 Bữa trưa của Minh | 0 | 38,8 | 39,0 | ~69 | 78,851 | Không thấy phương án mẫu riêng | 78,851 | Màn hình “Dừng lại” khoảng 31–38 s; chuyển cảnh ở 39 s; câu hỏi tổng kết 69–78 s. |
| V2 Hộp sữa ở cửa hàng | 0 | 59,7 | 60,0 | ~88 | 108,011 | Không thấy phương án mẫu riêng | 108,011 | Câu hỏi về hộp A 52–59 s; hộp B xuất hiện từ 60 s; thông tin bảo quản chưa rõ khoảng 79–83 s. |
| V3 Một tuần của An | 0 | 131,5 | 132,0 | ~147 | 155,467 | Không thấy phương án mẫu riêng | 155,467 | Nhật kí và câu hỏi/kế hoạch ban đầu đến khoảng 131 s; cảnh có cơm, rau, chuối bắt đầu 132 s; câu hỏi giữ hoặc sửa kế hoạch cuối video. |
| V4 Quả bóng cạnh ao | 0 | 61,5 | 62,0 | ~72 | 89,0 | 89,0–96,0 | 96,0 | Câu hỏi xử lí đầu khoảng 50–60 s; nhãn “Tớ biết bơi mà” từ 62 s; câu hỏi giữ hoặc sửa đến 88 s; đoạn kết từ 89 s. |

Các mốc này được đối chiếu bằng khung hình nhiều thời điểm, OCR trên chữ hiện trên video, dạng sóng âm và khoảng lặng và thời lượng tệp bằng `ffprobe`. **Chưa có công cụ nhận dạng tiếng Việt để xác minh từng câu thoại bằng âm thanh** trong môi trường chỉnh sửa này. Khi có bản chép lời, đối chiếu lại những ranh giới 38,8 / 59,7 / 131,5 / 61,5 giây và mốc 89 giây trước khi dùng như timecode đã xác minh bằng lời thoại. Không có câu thoại nào được tự chép hoặc suy đoán trong bảng.

Poster tương ứng là khung hình tại V1 00:24, V2 00:47, V3 01:40 và V4 00:24. Chúng được trích từ đúng tệp MP4 chính thức; không dùng lại tranh mô phỏng cảnh của bản cũ. Trên màn hình rộng, video và câu hỏi quan sát hiển thị cùng hàng; trên điện thoại, câu hỏi nằm ngay trước video. Nhãn dưới video báo mốc tự dừng của đoạn đang học.

Giao diện không ép chiều cao thẻ năng lực theo số dòng. Video có giới hạn chiều rộng để phần cần quan sát không chiếm quá nhiều chiều cao. Ở màn hình hẹp, bảng hướng dẫn giáo viên hiện thành từng khối có nhãn, không cần kéo ngang. Trang không tự cuộn khi một bước học được mở.

## Luồng học

1. Phát đoạn quan sát đến điểm dừng đầu; chỉ khi video đến mốc này mới mở ô phản hồi.
2. Nhập phản hồi có nội dung, tích xác nhận và nhấn hoàn thành phản hồi đầu. Sau đó mới mở dữ kiện bổ sung.
3. Phát đoạn dữ kiện mới; khi đoạn kết thúc mới mở lựa chọn giữ hoặc điều chỉnh.
4. Dù chọn cách nào, học sinh phải ghi phương án cuối và lí do. V4 chỉ hiện nút phát đoạn kết sau bước này.

Các câu trả lời mở không được tự chấm đúng hoặc sai. Nội dung nhập trên phiếu và phản hồi cá nhân **không lưu vào `localStorage`** để tránh lưu thông tin học sinh trên máy dùng chung. Khi chuyển từ phiên bản cũ, tùy chọn giao diện được giữ, nhưng tiến trình bản cũ được đặt lại vì điều kiện phản hồi đã thay đổi.

## Chạy và kiểm tra

```bash
python3 -m http.server 8080
```

Mở `http://localhost:8080` và thử bốn bài. Video cần mạng để phát từ R2. Nếu video lỗi, trang vẫn hiện poster và phần chữ, nhưng các bước tiếp theo không tự mở. Kiểm tra ở màn hình rộng và điện thoại, chế độ sáng và tối, cỡ chữ, phiếu in và điều kiện mở từng bước. Video không nằm trong ZIP.

## GitHub Pages

Đưa `index.html`, `css/`, `js/`, `images/` và `README.md` lên nhánh xuất bản; chọn Pages → Deploy from a branch → `main` → `/ (root)`. Đường dẫn tệp đều tương đối. Tài nguyên `dist/` phục vụ bản xem trước riêng và có thể bỏ qua khi tạo repository Pages nếu chỉ dùng trang ở thư mục gốc.
