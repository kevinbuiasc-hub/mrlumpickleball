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
4. Giữ tiêu đề hiển thị/H1 ngắn gọn, tối đa 60 ký tự; SEO Title nên tối đa 60 ký tự tính cả hậu tố thương hiệu. Không hy sinh Search Intent chỉ để đủ số ký tự.
5. Cập nhật thẻ canonical, meta description, og:title, og:description, og:url, og:image, og:image:alt và Twitter Card riêng cho bài viết.
6. Trong `singlePostsData`, khai báo `slug`, `title`, `seoTitle`, `seoDescription`, `excerpt`, `coverImage` (bắt buộc), `imageAlt`, `date`, `readTime`, `category` và các dữ liệu nội dung cần thiết. `coverImage` phải trỏ đến ảnh đại diện riêng của bài viết; không để component bài viết liên quan tự dùng ảnh mặc định nếu đã có ảnh phù hợp.
7. Duy trì `Article`/`BlogPosting` JSON-LD và `BreadcrumbList` JSON-LD; thông tin headline, image, author, datePublished, dateModified và canonical phải khớp nội dung HTML.
8. Thêm bài vào dữ liệu danh sách tại `kien-thuc.html`.
9. Thêm URL vào `sitemap.xml` và cập nhật `lastmod` khi nội dung thực sự được cập nhật.
10. Thêm ảnh bài viết vào `Media/` hoặc `Images/`, dùng URL ảnh tuyệt đối, tối ưu dung lượng, khai báo Alt Text mô tả đúng ảnh.
11. Không đổi slug sau khi xuất bản. Nếu bắt buộc đổi, thêm chuyển hướng 301 trong `_redirects`.

## Lưu ý

- Không lưu bài viết mới ở thư mục gốc repository.
- `bai-viet.html` là template/khung hiển thị, không phải nơi lưu từng bài viết.
- Giữ nguyên các URL cũ bằng chuyển hướng sau khi di chuyển bài.
