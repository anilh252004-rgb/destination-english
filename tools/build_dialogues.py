"""Tạo data/dialogues.js từ dữ liệu hội thoại Antigravity soạn (ở D:/Destination).
Chỉ THÊM dữ liệu mới: từ nào đã có trong vocab các Unit hoặc trong keyPhrases của hội thoại thì bỏ qua.
Cách chạy: python -I tools/build_dialogues.py   (đứng ở thư mục website)"""
import json, os, re, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8")

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
SRC = os.path.dirname(WEB)  # D:/Destination
J = os.path.join(SRC, "dialogues_50_economy_logistics.json")
V = os.path.join(SRC, "Vocabulary-and-Phrases_50-Dialogues_Economy-Logistics-Supply-Chain.md")
OUT = os.path.join(WEB, "data", "dialogues.js")


def key(s):
    s = s.lower().replace("’", "'")
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"[^a-z0-9' /-]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


# Từ đã có trong các Unit (đọc bằng node để dùng đúng dữ liệu JS)
js = ("const vm=require('vm'),fs=require('fs');const c={window:{}};vm.createContext(c);"
      "for(const f of ['b2_part1.js','b2_part2.js','c1c2_part1.js','c1c2_part2.js'])"
      "vm.runInContext(fs.readFileSync('data/'+f,'utf8'),c);"
      "process.stdout.write(JSON.stringify(c.window.DEST_UNITS.flatMap(u=>u.vocab.map(v=>v.en))))")
unit_words = json.loads(subprocess.run(["node", "-e", js], cwd=WEB, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
have = {key(w) for w in unit_words}

data = json.load(open(J, encoding="utf-8"))
dialogues = data["dialogues"]
for d in dialogues:
    for k in d["keyPhrases"]:
        have.add(key(k["en"]))

# Bảng từ vựng Phần 1 (A–F) và mẫu câu Phần 2
md = open(V, encoding="utf-8").read()
part1, part2 = md.split("# Phần 2", 1)
part2 = part2.split("# Phần 3", 1)[0]
cats = {"A": "economy", "B": "logistics", "C": "supply-chain", "D": "procurement", "E": "import-export", "F": "abbr"}
# Giữ nguyên danh sách từ của bản trước (đúng thứ tự) vì thẻ từ dùng khóa "dlgw#<số thứ tự>"; từ mới chỉ nối vào cuối.
words, kept = [], 0
if os.path.exists(OUT):
    js_old = ("const vm=require('vm'),fs=require('fs');const c={window:{}};vm.createContext(c);"
              "vm.runInContext(fs.readFileSync('data/dialogues.js','utf8'),c);"
              "process.stdout.write(JSON.stringify(c.window.DEST_DIALOGUES.words))")
    words = json.loads(subprocess.run(["node", "-e", js_old], cwd=WEB, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
    kept = len(words)
    for w in words:
        have.add(key(w["en"]))
skipped, cur = 0, None
for line in part1.splitlines():
    m = re.match(r"^## ([A-F])\.", line)
    if m:
        cur = cats[m.group(1)]
        continue
    if not cur or not line.startswith("|") or line.startswith("|---") or line.startswith("| Term") or line.startswith("| Abbr"):
        continue
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if cur == "abbr":
        if len(cells) < 3:
            continue
        en, pos, vi, ids = cells[0], "abbr", cells[2] + " (" + cells[1] + ")", ""
    else:
        if len(cells) < 4:
            continue
        en, pos, vi, ids = cells
    k = key(en)
    if not k or k in have:
        skipped += 1
        continue
    have.add(k)
    refs = [int(x) for x in re.findall(r"\d+", ids)]
    words.append({"en": en, "pos": pos, "vi": vi, "cat": cur, "d": refs})

phrases, group = [], None
for line in part2.splitlines():
    m = re.match(r"^### \d+\. (.+)$", line)
    if m:
        group = {"h": m.group(1).strip(), "items": []}
        phrases.append(group)
        continue
    if group is None or not line.startswith("|") or line.startswith("|---") or line.startswith("| Phrase"):
        continue
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if len(cells) >= 2:
        group["items"].append({"en": cells[0], "vi": cells[1], "d": [int(x) for x in re.findall(r"\d+", cells[2] if len(cells) > 2 else "")]})

out = {"title": data["title"], "version": data.get("version", 1), "dialogues": dialogues, "words": words, "phrases": phrases}
with open(OUT, "w", encoding="utf-8") as f:
    f.write("/* Destination Path – 50 hội thoại công việc (Kinh tế, Logistics, Chuỗi cung ứng, Thu mua, XNK)\n"
            "   Sinh tự động bằng tools/build_dialogues.py từ dữ liệu Antigravity biên soạn. Không sửa tay. */\n")
    f.write("window.DEST_DIALOGUES = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n")

n_lines = sum(len(d["lines"]) for d in dialogues)
n_kp = sum(len(d["keyPhrases"]) for d in dialogues)
n_ph = sum(len(g["items"]) for g in phrases)
print(f"{len(dialogues)} hội thoại, {n_lines} câu, {n_kp} cụm từ chính; giữ {kept} từ cũ, thêm {len(words) - kept} từ mới "
      f"(bỏ {skipped} từ đã có); {n_ph} mẫu câu trong {len(phrases)} nhóm -> {OUT}")
