# Destination Path – Ngữ pháp & Từ vựng tiếng Anh B2 → C2

Web tự học tiếng Anh cho người Việt, trình độ B2, C1, C2:

- **54 Unit** xen kẽ ngữ pháp và từ vựng theo chủ đề.
- **1.931 bài tập** chấm ngay, có giải thích tiếng Việt: Bộ 1 cơ bản, Bộ 2 mở rộng, **Bộ 3 kiểu đề thi Cambridge** (viết lại câu có từ khóa, điền một từ, tìm và sửa lỗi) cho 27 Unit ngữ pháp, chế độ trộn 10 câu.
- **68 hội thoại công việc** (kinh tế, vận tải, xe tải, chi phí, thu mua, đàm phán, xuất nhập khẩu) luyện **shadowing**: nghe, nhại theo, nhập vai, ghi âm, chấm phát âm.
- **700+ từ vựng và cụm từ**, 89 mẫu câu, thẻ từ lặp lại ngắt quãng.
- **Ghi chú cá nhân**: nút 📝 ghi nhanh trên mọi trang, gắn với bài đang học, tìm kiếm, ghim, tải về .txt.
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
| `data/*.js` | Nội dung các Unit (`window.DEST_UNITS`), bài tập bổ sung (`DEST_EXTRA`), hội thoại (`DEST_DIALOGUES`) |
| `assets/talk.js` | Trang hội thoại và shadowing |
| `assets/notes.js` | Trang ghi chú và nút ghi nhanh (lưu ở `S.notes`) |
| `tools/check_data.js`, `tools/check_extra.js` | Kiểm tra dữ liệu |
| `tools/build_bo3.py`, `tools/check_bo3.js` | Sinh `data/extra3.js` từ `../bai_tap_bo3/*.md` và kiểm tra Bộ 3 |
| `tools/build_dialogues.py` | Sinh `data/dialogues.js` từ dữ liệu hội thoại (giữ thứ tự cũ, chỉ thêm mới) |

## Bản quyền nội dung

- Tên các chủ điểm Unit dựa theo chương trình ngữ pháp – từ vựng phổ biến ở trình độ B2–C2.
- Toàn bộ giải thích, câu ví dụ và bài tập do dự án **tự biên soạn**, không sao chép từ giáo trình có bản quyền.
- "Destination" là tên bộ sách của Macmillan Education. Dự án này không liên kết với nhà xuất bản.
