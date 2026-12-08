"""Kiểm tra đáp án câu hỏi bằng SymPy, độc lập với lời giải.

Cách dùng:
    pip install -r scripts/requirements.txt
    python scripts/verify_questions.py content/questions/file.json          # chỉ báo cáo
    python scripts/verify_questions.py content/questions/file.json --write  # ghi checks.sympy vào file

Trường "verify" của mỗi câu (viết bằng cú pháp SymPy, không phải LaTeX):
  mcq:        {"expr": "expand((x+2)**2)", "options": ["x**2+4*x+4", "...", "...", "..."]}
              -> expr phải bằng đúng options[answer] và KHÁC cả 3 lựa chọn còn lại.
  short:      {"expr": "101**2 - 99**2"}  -> expr phải bằng số trong answer.
  true_false: {"statements": ["Eq(expand((x-3)**2), x**2-6*x+9)", null, ...]}
              -> Eq(A, B) nghĩa là A = B với mọi giá trị của biến. Mỗi mệnh đề tính ra True/False phải khớp answer[i]; null = máy không kiểm được.
  Không có "verify" -> checks.sympy = "not_applicable" (ví dụ câu lý thuyết hình học).
  Kết quả: pass / fail / not_applicable. Câu fail không được duyệt.
"""

import json
import sys

import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations

SYMBOLS = {name: sp.Symbol(name) for name in "abcdmnpqtuvxyz"}


def parse(text):
    return parse_expr(str(text), local_dict=dict(SYMBOLS), transformations=standard_transformations, evaluate=True)


def as_set(value):
    if isinstance(value, (list, tuple, set, sp.FiniteSet)):
        return {sp.nsimplify(sp.simplify(v)) for v in value}
    return None


def equal(a, b):
    sa, sb = as_set(a), as_set(b)
    if sa is not None or sb is not None:
        return sa == sb
    if isinstance(a, (bool, sp.logic.boolalg.BooleanAtom)) or isinstance(b, (bool, sp.logic.boolalg.BooleanAtom)):
        return bool(a) == bool(b)
    return sp.simplify(a - b) == 0


def truth(value):
    # Eq(A, B) trong verify nghĩa là "A = B với mọi giá trị biến" (hằng đẳng thức).
    if isinstance(value, sp.Equality):
        return sp.simplify(value.lhs - value.rhs) == 0
    value = sp.simplify(value)
    if value in (sp.true, True):
        return True
    if value in (sp.false, False):
        return False
    raise ValueError(f"mệnh đề không ra được True/False: {value}")


def check(q):
    v = q.get("verify")
    if not v:
        return "not_applicable", "không có verify"
    t = q.get("type")
    if t == "mcq":
        expr = parse(v["expr"])
        opts = [parse(o) for o in v["options"]]
        if len(opts) != 4:
            return "fail", "verify.options phải có 4 phần tử"
        matches = [i for i, o in enumerate(opts) if equal(expr, o)]
        if matches != [q["answer"]]:
            return "fail", f"đáp án máy tính khớp lựa chọn {matches}, file ghi {q['answer']}"
        return "pass", "đúng 1 lựa chọn khớp"
    if t == "short":
        expr = parse(v["expr"])
        target = sp.nsimplify(str(q["answer"]).replace(",", "."))
        if not equal(expr, target):
            return "fail", f"máy tính ra {sp.simplify(expr)}, file ghi {q['answer']}"
        return "pass", "đáp số khớp"
    if t == "true_false":
        stmts = v.get("statements", [])
        if len(stmts) != 4:
            return "fail", "verify.statements phải có 4 phần tử"
        checked = 0
        for i, s in enumerate(stmts):
            if s is None:
                continue
            got = truth(parse(s))
            if got != q["answer"][i]:
                return "fail", f"ý {'abcd'[i]}: máy tính ra {got}, file ghi {q['answer'][i]}"
            checked += 1
        if checked < 4:
            return "not_applicable", f"chỉ kiểm được {checked}/4 ý, cần người kiểm phần còn lại"
        return "pass", "4 ý khớp"
    return "fail", f"type lạ: {t}"


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    path = sys.argv[1]
    write = "--write" in sys.argv
    with open(path, encoding="utf-8") as f:
        questions = json.load(f)
    failed = 0
    for q in questions:
        try:
            status, detail = check(q)
        except Exception as e:  # noqa: BLE001
            status, detail = "fail", f"lỗi khi tính: {e}"
        failed += status == "fail"
        print(f"{status:15} {q.get('id')}: {detail}")
        q.setdefault("checks", {})["sympy"] = status
    if write:
        with open(path, "w", encoding="utf-8") as f:
            json.dump(questions, f, ensure_ascii=False, indent=2)
            f.write("\n")
    print(f"\n{len(questions)} câu, {failed} câu fail")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
