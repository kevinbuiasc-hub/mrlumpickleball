# Triển khai bộ đếm lượt xem MR LỤM Pickleball

## Thành phần đã thêm vào repository

- `view-counter.js`: script dùng chung cho các trang bài viết.
- `cloudflare/worker.js`: API Worker nhận lượt xem và lưu tổng vào KV.
- `cloudflare/wrangler.toml`: cấu hình Worker và binding KV.
- Các trang bài viết đang có trong `bai-viet/` đã nhúng script dùng chung.

## Cách hoạt động

- Một lượt xem được ghi nhận khi trình duyệt mở bài viết và gọi API.
- Cùng một trình duyệt chỉ được tính một lần cho cùng bài viết trong 24 giờ.
- Mỗi bài viết có bộ đếm riêng theo slug URL.
- Định danh trình duyệt được lưu bằng cookie ngẫu nhiên, HttpOnly, Secure, SameSite=Lax; không lưu IP hoặc thông tin cá nhân.
- Nếu API lỗi hoặc Cloudflare chưa được cấu hình, nội dung bài viết vẫn hoạt động bình thường; phần bộ đếm sẽ tự ẩn.

Lưu ý: Cloudflare KV có tính nhất quán cuối cùng và thao tác tăng số đếm không phải phép cộng nguyên tử. Với website lưu lượng vừa/nhỏ, đây là phương án gọn nhẹ; số đếm có thể lệch nhẹ nếu có nhiều lượt truy cập đồng thời.

## Thiết lập trên Cloudflare

1. Mở Cloudflare Dashboard và chọn tài khoản chứa zone `mrlumpickleball.com`.
2. Vào **Workers & Pages → KV**, tạo namespace tên `MRLUM_VIEWS`.
3. Mở namespace vừa tạo, sao chép Namespace ID.
4. Thay giá trị `REPLACE_WITH_CLOUDFLARE_KV_NAMESPACE_ID` trong `cloudflare/wrangler.toml` bằng ID vừa sao chép.
5. Vào **Workers & Pages → Create → Worker**. Tạo Worker tên `mrlum-view-counter`.
6. Dán nội dung file `cloudflare/worker.js` vào Worker và Deploy.
7. Trong Worker → **Settings → Bindings**, thêm KV namespace binding:
   - Variable name: `VIEWS`
   - KV namespace: `MRLUM_VIEWS`
   Lưu và Deploy lại nếu Cloudflare yêu cầu.
8. Trong Worker → **Settings → Domains & Routes**, thêm route:
   - `mrlumpickleball.com/api/*`
   - Zone: `mrlumpickleball.com`
9. Đảm bảo DNS record của domain đang bật proxy (mây cam) để route Worker được áp dụng. Không thay đổi bản ghi GitHub Pages nếu chưa kiểm tra cấu hình DNS hiện tại.

## Kiểm tra sau khi cấu hình

Mở một bài viết, ví dụ:

`https://mrlumpickleball.com/bai-viet/pickleball-la-gi-huong-dan-tim-hieu-mon-the-thao-pickleball/`

Phần metadata tác giả sẽ xuất hiện dòng **Lượt xem: ...**. Tải lại trang trong vòng 24 giờ: số đếm không tăng. Sau 24 giờ, lượt xem tiếp theo từ trình duyệt đó sẽ được tính.

Có thể kiểm tra API bằng DevTools → Network, tìm request `/api/views?slug=...`; phản hồi hợp lệ có dạng JSON với trường `slug` và `views`.

## Ghi chú triển khai

GitHub Pages sẽ tự xuất bản các file website sau khi commit lên nhánh `main`. Worker là dịch vụ Cloudflare độc lập nên vẫn cần hoàn tất các bước tạo KV, binding và route nêu trên trong Cloudflare Dashboard.
