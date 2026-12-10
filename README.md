# Destination Path – Ngữ pháp & Từ vựng tiếng Anh B2 → C2

Web tự học tiếng Anh cho người Việt, trình độ B2, C1, C2:

- **54 Unit** xen kẽ ngữ pháp và từ vựng theo chủ đề.
- **690 bài tập** chấm ngay, có giải thích tiếng Việt.
- **626 từ vựng** kèm ví dụ, nút đọc to, thẻ từ lặp lại ngắt quãng.
- **Sổ lỗi sai** và **kế hoạch 30 ngày**.

Ví dụ trong bài gắn nhiều với công việc văn phòng, thu mua, logistics và xuất nhập khẩu.

## Chạy trên máy

Web tĩnh (HTML/CSS/JS thuần, không cần build):

```
python -m http.server 8790
```

Sau đó mở http://localhost:8790. Tiến độ học lưu trong trình duyệt (localStorage).

## Cấu trúc

| Đường dẫn | Vai trò |
|---|---|
| `index.html` | Khung trang |
| `assets/app.js` | Router, bài tập, thẻ từ, kế hoạch, sổ lỗi sai |
| `assets/app.css` | Giao diện sáng/tối, responsive |
| `data/*.js` | Nội dung các Unit (`window.DEST_UNITS`) |
| `tools/check_data.js` | Kiểm tra dữ liệu: `node tools/check_data.js` |

## Bản quyền nội dung

- Tên các chủ điểm Unit dựa theo chương trình ngữ pháp – từ vựng phổ biến ở trình độ B2–C2.
- Toàn bộ giải thích, câu ví dụ và bài tập do dự án **tự biên soạn**, không sao chép từ giáo trình có bản quyền.
- "Destination" là tên bộ sách của Macmillan Education. Dự án này không liên kết với nhà xuất bản.
