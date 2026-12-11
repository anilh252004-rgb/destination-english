# Destination Path – Ngữ pháp & Từ vựng tiếng Anh B2 → C2

Web tự học tiếng Anh cho người Việt, trình độ B2, C1, C2:

- **54 Unit** xen kẽ ngữ pháp và từ vựng theo chủ đề.
- **1.931 bài tập** chấm ngay, có giải thích tiếng Việt: Bộ 1 cơ bản, Bộ 2 mở rộng, **Bộ 3 kiểu đề thi Cambridge** (viết lại câu có từ khóa, điền một từ, tìm và sửa lỗi) cho 27 Unit ngữ pháp, chế độ trộn 10 câu.
- **68 hội thoại công việc** (kinh tế, vận tải, xe tải, chi phí, thu mua, đàm phán, xuất nhập khẩu) luyện **shadowing**: nghe, nhại theo, nhập vai, ghi âm, chấm phát âm.
- **700+ từ vựng và cụm từ**, 89 mẫu câu, thẻ từ lặp lại ngắt quãng.
- **Ghi chú cá nhân**: nút 📝 ghi nhanh trên mọi trang, gắn với bài đang học, tìm kiếm, ghim, tải về .txt.
- **Tra từ Cambridge Dictionary**: bôi đen từ tiếng Anh bất kỳ hoặc bấm 📖 cạnh từ vựng để mở trang Cambridge (Anh–Việt / Anh–Anh) ở tab mới.
- **Từ của tôi**: tự thêm từ mới (gõ tay, nhập nhiều dòng, hoặc bôi đen từ trên web → ＋ Thêm thẻ); từ tự vào bộ thẻ ôn, tải về .csv.
- **Sao lưu / Khôi phục** (`#/backup`): tải tiến độ thành file .json, khôi phục ở máy khác theo kiểu gộp hoặc thay thế, có hoàn tác.
- **Sổ lỗi sai** và **kế hoạch 30 ngày**.
- **Hệ thống Ngữ pháp Thích ứng AI (`#/map`, `#/tutor` và tab `🧠 Mind Map & AI` trong từng Unit):**
  - **Đồ thị Tri thức B2 → C2 & Mind Map Cấu trúc**: trực quan hóa 27 Unit ngữ pháp theo 11 cụm chuyên đề, cầu nối nền tảng – biến đổi đề thi và độ làm chủ (Mastery & Ebbinghaus Retention) theo thời gian thực.
  - **Gia sư AI & Chẩn đoán lỗi sâu**: phân tích 18 nhóm bẫy ngữ pháp người Việt hay mắc (trực tiếp ngay khi làm bài tập hoặc kiểm tra câu tiếng Anh tự viết), rada năng lực 11 cụm và tùy chỉnh ngữ cảnh (*Logistics & Thu mua*, *Kinh doanh*, *Tổng hợp*).
  - **Bộ sinh đề luyện cá nhân hóa, Xưởng lắp câu (Sentence Builder), SRS Ngữ pháp chủ động & Phòng khám biên tập Email/Báo cáo thực tế**.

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
| `assets/mywords.js` | Trang Từ của tôi và khung thêm thẻ nhanh (lưu ở `S.myWords`, khóa thẻ `my#id`) |
| `assets/backup.js` | Sao lưu / khôi phục tiến độ bằng file .json (bỏ khóa Gemini), gộp hoặc thay thế, hoàn tác |
| `assets/dict.js` | Tra từ Cambridge Dictionary (chỉ mở liên kết, không nhúng nội dung) |
| `assets/notes.js` | Trang ghi chú và nút ghi nhanh (lưu ở `S.notes`) |
| `data/grammar_ai_data.js` | Đồ thị tri thức 27 Unit ngữ pháp, 18 quy tắc bắt lỗi, khung sinh đề động, Xưởng lắp câu, SRS & bài thực tế |
| `assets/grammar_engine.js` | Động cơ AI thích ứng: Mastery/Retention, chẩn đoán lỗi sâu, sinh đề cá nhân hóa, Gia sư AI (`S.ai`) |
| `assets/adaptive_ui.js`, `assets/adaptive_ai.css` | Giao diện `#/map`, `#/tutor`, bảng lộ trình AI trang chủ & tab `🧠 Mind Map & AI` trong từng Unit |
| `tools/check_data.js`, `tools/check_extra.js`, `tools/check_ai.js` | Kiểm tra dữ liệu, bản quyền và kiểm thử tự động toàn bộ tính năng |
| `tools/build_bo3.py`, `tools/check_bo3.js` | Sinh `data/extra3.js` từ `../bai_tap_bo3/*.md` và kiểm tra Bộ 3 |
| `tools/build_dialogues.py` | Sinh `data/dialogues.js` từ dữ liệu hội thoại (giữ thứ tự cũ, chỉ thêm mới) |

## Bản quyền nội dung

- Tên các chủ điểm Unit dựa theo chương trình ngữ pháp – từ vựng phổ biến ở trình độ B2–C2.
- Toàn bộ giải thích, câu ví dụ và bài tập do dự án **tự biên soạn**, không sao chép từ giáo trình có bản quyền.
- "Destination" là tên bộ sách của Macmillan Education. Dự án này không liên kết với nhà xuất bản.
