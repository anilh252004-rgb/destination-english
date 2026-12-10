"""Đọc ../bai_tap_bo3/*.md (Bộ 3 – bài tập ngữ pháp kiểu đề thi) và sinh data/extra3.js.

Định dạng xem ../bai_tap_bo3/00_nguon_va_quy_uoc.md. Chạy: python tools/build_bo3.py
Lỗi định dạng được in ra kèm tên file và số dòng; có lỗi thì không ghi file.
"""
import json, pathlib, re, sys

sys.stdout.reconfigure(encoding="utf-8")
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT.parent / "bai_tap_bo3"
OUT = ROOT / "data" / "extra3.js"

FIELDS = {"Câu gốc": "q", "Từ khóa": "key", "Câu mới": "lead", "Câu": "q", "Đáp án": "a", "Giải thích": "why"}
UNIT_RE = re.compile(r"^##\s+((?:b2|c1c2)-\d{2})\b")
Q_RE = re.compile(r"^###\s+\d+\.\s*(mc|gap|rewrite)\s*$", re.I)
OPT_RE = re.compile(r"^([A-D])[.)]\s+(.+)$")
FIELD_RE = re.compile(r"^(Câu gốc|Từ khóa|Câu mới|Câu|Đáp án|Giải thích)\s*:\s*(.*)$")

errors = []
units = {}  # id -> list


def finish(cur, where):
    if cur is None:
        return
    q, f, ln = cur
    t = q["t"]
    need = {"mc": ["q", "a", "why"], "gap": ["q", "a", "why"], "rewrite": ["q", "key", "lead", "a", "why"]}[t]
    miss = [k for k in need if not q.get(k)]
    if miss:
        errors.append(f"{f}:{ln} câu {t} thiếu {', '.join(miss)}")
        return
    if t == "mc":
        if len(q.get("opts", [])) != 4:
            errors.append(f"{f}:{ln} câu mc cần đúng 4 lựa chọn A–D")
            return
        letter = q["a"].strip().upper()[:1]
        if letter not in "ABCD" or not letter:
            errors.append(f"{f}:{ln} đáp án mc phải là A, B, C hoặc D")
            return
        q["a"] = "ABCD".index(letter)
    else:
        q["a"] = [s.strip() for s in q["a"].split("|") if s.strip()]
    if t == "rewrite":
        q["key"] = q["key"].strip().upper()
    obj = {"t": t, "q": q["q"].strip()}
    if t == "mc":
        obj["opts"] = q["opts"]
    if t == "rewrite":
        obj["key"] = q["key"]
        obj["lead"] = q["lead"].strip()
    obj["a"] = q["a"]
    obj["why"] = q["why"].strip()
    where.append(obj)


for path in sorted(SRC.glob("*.md")):
    if path.name.startswith("00"):
        continue
    unit = None
    cur = None
    fence = False
    for ln, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if line.startswith("```"):
            fence = not fence
            continue
        if fence or not line:
            continue
        m = UNIT_RE.match(line)
        if m:
            if unit is not None:
                finish(cur, units[unit])
            cur = None
            unit = m.group(1)
            if unit in units:
                errors.append(f"{path.name}:{ln} Unit {unit} xuất hiện hai lần")
            units.setdefault(unit, [])
            continue
        m = Q_RE.match(line)
        if m:
            if unit is None:
                errors.append(f"{path.name}:{ln} câu hỏi nằm ngoài Unit")
                continue
            finish(cur, units[unit])
            cur = ({"t": m.group(1).lower(), "opts": []}, path.name, ln)
            continue
        if cur is None:
            continue  # tiêu đề phụ, ghi chú
        q = cur[0]
        m = OPT_RE.match(line)
        if m and q["t"] == "mc" and "a" not in q:
            q["opts"].append(m.group(2).strip())
            continue
        m = FIELD_RE.match(line)
        if m:
            q[FIELDS[m.group(1)]] = m.group(2)
            continue
        errors.append(f"{path.name}:{ln} không hiểu dòng: {line[:70]}")
    if unit is not None:
        finish(cur, units[unit])

if errors:
    print("\n".join("LỖI  " + e for e in errors))
    print(f"{len(errors)} lỗi định dạng, chưa ghi file.")
    sys.exit(1)

data = [{"unit": u, "exercises": units[u]} for u in sorted(units)]
OUT.write_text(
    "// Sinh tự động từ bai_tap_bo3/*.md bằng tools/build_bo3.py – đừng sửa tay.\n"
    "window.DEST_EXTRA3 = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n",
    encoding="utf-8",
)
n = sum(len(x["exercises"]) for x in data)
print(f"Đã ghi {OUT.relative_to(ROOT)}: {len(data)} Unit, {n} câu.")
