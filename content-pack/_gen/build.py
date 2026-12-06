import json, random, os
from data1 import APT, QF
from data2 import DBG, NOTES, IQ, WEB_MCQ
random.seed(7)
OUT = ".."
def mk(correct, wrong):
    o = [correct] + list(wrong); random.shuffle(o); return o, o.index(correct)
def game(g, topic, diff, q, correct, wrong, expl, code=""):
    o, a = mk(correct, wrong)
    return {"game": g, "topic": topic, "difficulty": diff, "question": q, "code": code, "options": o, "answerIndex": a, "explanation": expl}
apt = [game("aptitude", t, d, q, c, w, e) for t, d, q, c, w, e in APT]
qf = [game("quickfire", s, d, q, c, w, e) for s, L in QF.items() for d, q, c, w, e in L]
dbg = [game("debug", t, d, "What is the bug in this code?", c, w, e, code) for t, d, code, c, w, e in DBG]
for name, data in [("games_aptitude", apt), ("games_quickfire", qf), ("games_debug", dbg)]:
    json.dump(data, open(f"{OUT}/{name}.json", "w", encoding="utf8"), indent=1, ensure_ascii=False)
L = "ABCD"
def mcq_block(title, module, diff, items):
    s = f"@type: mcq\n@title: {title}\n@module: {module}\n@difficulty: {diff}\n\n"
    for i, (q, c, w, e) in enumerate(items, 1):
        o, a = mk(c, w)
        s += f"Q{i}. {q}\n" + "".join(f"{L[k]}) {x}\n" for k, x in enumerate(o)) + f"Answer: {L[a]}\nExplanation: {e}\n\n"
    return s
SUB = {"dsa": ("DSA", "DSA"), "oops": ("OOPS", "OOPS"), "dbms": ("DBMS", "DBMS"), "os": ("OS", "OS"), "cn": ("CN", "CN")}
docs = {}
for slug, (label, key) in SUB.items():
    mods = NOTES[slug]; parts = []
    for mod, sub, body in mods:
        parts.append(f"@type: note\n@title: {sub}\n@module: {mod}\n@subtopic: {sub}\n\n{body}\n")
    for d in ("Easy", "Medium", "Hard"):
        items = [(q, c, w, e) for dd, q, c, w, e in QF[key] if dd == d]
        parts.append(mcq_block(f"{label} MCQ Set - {d}", mods[0][0], d, items))
    allq = [(q, c, w, e) for dd, q, c, w, e in QF[key]]
    parts.append(mcq_block(f"{label} Practice Quiz", mods[0][0], "Medium", allq).replace("@type: mcq", "@type: quiz"))
    parts.append("@type: interviewQuestion\n@module: " + mods[0][0] + "\n" + "\n".join(f"Q: {q}\nA: {a}\n" for q, a in IQ[slug]))
    docs[slug] = "\n---\n".join(parts)
# aptitude course: group by topic
parts = []
for mod, sub, body in NOTES["aptitude"]:
    parts.append(f"@type: note\n@title: {sub}\n@module: {mod}\n@subtopic: {sub}\n\n{body}\n")
topics = {}
for t, d, q, c, w, e in APT: topics.setdefault(t, []).append((q, c, w, e))
for t, items in topics.items(): parts.append(mcq_block(f"{t} Practice", "Module 1: Quant shortcuts", "Medium", items))
parts.append("@type: mockTest\n@title: Aptitude Full Mock Test\n@module: Module 1: Quant shortcuts\n@duration: 40\n@positive: 1\n@negative: 0.33\n\n" + mcq_block("x", "x", "x", [(q, c, w, e) for t, d, q, c, w, e in APT]).split("\n\n", 1)[1])
parts.append("@type: interviewQuestion\n@module: Module 1: Quant shortcuts\n" + "\n".join(f"Q: {q}\nA: {a}\n" for q, a in IQ["aptitude"]))
docs["aptitude"] = "\n---\n".join(parts)
parts = []
for mod, sub, body in NOTES["webdev"]:
    parts.append(f"@type: note\n@title: {sub}\n@module: {mod}\n@subtopic: {sub}\n\n{body}\n")
parts.append(mcq_block("Web Development MCQ Set", "Module 1: Frontend", "Easy", [(q, c, w, e) for q, c, w, e in WEB_MCQ]))
parts.append("@type: interviewQuestion\n@module: Module 1: Frontend\n" + "\n".join(f"Q: {q}\nA: {a}\n" for q, a in IQ["webdev"]))
docs["webdev"] = "\n---\n".join(parts)
parts = []
for mod, sub, body in NOTES["interview"]:
    parts.append(f"@type: note\n@title: {sub}\n@module: {mod}\n@subtopic: {sub}\n\n{body}\n")
parts.append("@type: interviewQuestion\n@module: Module 1: Preparation\n" + "\n".join(f"Q: {q}\nA: {a}\n" for q, a in IQ["interview"]))
docs["interview"] = "\n---\n".join(parts)
for slug, txt in docs.items():
    open(f"{OUT}/course_{slug}.txt", "w", encoding="utf8").write(txt)
print(len(apt), len(qf), len(dbg), list(docs))
