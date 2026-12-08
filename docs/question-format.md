# Định dạng câu hỏi

Mỗi file trong `content/questions/` là một mảng JSON. Một câu hỏi:

| Trường | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `id` | có | Mã duy nhất, dạng `T8-B06-0001` (lớp, bài, số thứ tự) |
| `lesson_id` | có | Mã bài trong `content/curriculum`, ví dụ `t8-b06` |
| `grade` | có | 6, 7, 8 hoặc 9, phải khớp `lesson_id` |
| `type` | có | `mcq` (4 lựa chọn), `true_false` (4 ý Đúng/Sai), `short` (trả lời ngắn bằng số) |
| `level` | có | `nhan_biet`, `thong_hieu`, `van_dung`, `van_dung_cao` |
| `content` | có | Đề bài, công thức trong `$...$` |
| `options` | mcq, true_false | Đúng 4 chuỗi, không trùng nhau. `short` để `null` |
| `answer` | có | mcq: số 0-3 · true_false: `[true, false, true, true]` · short: chuỗi số `"400"`, `"-2,5"` |
| `solution` | có | Lời giải từng bước, xuống dòng bằng `\n` |
| `verify` | nên có | Biểu thức SymPy để máy tính lại đáp án, xem `scripts/verify_questions.py` |
| `checks` | tự điền | `sympy`: pass / fail / not_applicable · `ai_review`: pass |
| `source` | không | `ai`, `toan`, `sgk`... |

## Quy trình đưa câu hỏi lên web

1. Soạn câu (AI sinh hoặc Toàn tự soạn) đúng bài trong mục lục, không dùng kiến thức bài sau.
2. `npm run check:questions` kiểm tra mã bài, dạng đáp án, LaTeX.
3. `python scripts/verify_questions.py content/questions/<file>.json --write` để máy tính lại đáp án.
4. Một lượt AI khác giải lại từng câu từ đầu (không xem đáp án), so sánh; khớp hết thì ghi `"ai_review": "pass"`.
5. Dán file vào trang `/admin/nhap`. Câu vào ở trạng thái **Chờ duyệt**.
6. Toàn đọc từng câu ở `/admin`, bấm **Duyệt**. Database từ chối duyệt nếu thiếu bước 3 hoặc 4.

Sửa đề, đáp án hoặc lời giải của câu đã duyệt thì câu tự quay về Chờ duyệt.
