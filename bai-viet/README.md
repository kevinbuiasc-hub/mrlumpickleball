# Thư mục bài viết – MR LỤM Pickleball

Tất cả bài viết đã xuất bản được lưu tập trung tại đây.

## Cấu trúc chuẩn

```
bai-viet/
  ten-bai-viet-1/
    index.html
  ten-bai-viet-2/
    index.html
  ten-bai-viet-3/
    index.html
  README.md
```

## Quy tắc xuất bản bài mới

1. Tạo một thư mục con theo slug không dấu, chữ thường, nối từ bằng dấu gạch ngang.
2. Đặt file nội dung tại `bai-viet/<slug>/index.html`.
3. Dùng URL chính thức: `https://mrlumpickleball.com/bai-viet/<slug>/`.
4. Cập nhật thẻ canonical, og:url, og:image và Twitter Card riêng cho bài viết.
5. Thêm bài vào dữ liệu danh sách tại `kien-thuc.html`.
6. Thêm URL vào `sitemap.xml`.
7. Thêm ảnh bài viết vào `Media/` hoặc `Images/` và dùng URL ảnh tuyệt đối.
8. Không đổi slug sau khi xuất bản. Nếu bắt buộc đổi, thêm chuyển hướng 301 trong `_redirects`.

## Lưu ý

- Không lưu bài viết mới ở thư mục gốc repository.
- `bai-viet.html` là template/khung hiển thị, không phải nơi lưu từng bài viết.
- Giữ nguyên các URL cũ bằng chuyển hướng sau khi di chuyển bài.
