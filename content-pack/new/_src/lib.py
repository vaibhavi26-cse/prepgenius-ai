# Compact content DSL -> importer text (+ docx).  Q = (question, a, b, c, d, "A".."D", explanation)
import sys
L="ABCD"
def qblock(qs, expl=True):
    out=[]
    for i,q in enumerate(qs,1):
        t,a,b,c,d,ans,*e=q
        assert ans in L, (t,ans)
        opts=[a,b,c,d]
        fixed=any(o.lower().split(" ")[0] in ("both","neither","none","all","any") for o in opts)
        if not fixed:   # spread the right answers over A-D so students cannot guess a pattern
            import random
            r=random.Random(t); right=opts[L.index(ans)]; r.shuffle(opts); ans=L[opts.index(right)]
        a,b,c,d=opts
        out+= [f"Q{i}. {t}",f"A) {a}",f"B) {b}",f"C) {c}",f"D) {d}",f"Answer: {ans}"]
        if expl and e and e[0]: out.append(f"Explanation: {e[0]}")
        out.append("")
    return "\n".join(out).rstrip()
def build(c):
    B=[]
    for t,mod,sub,body in c["notes"]:
        B.append(f"@type: note\n@title: {t}\n@module: {mod}\n@subtopic: {sub}\n\n{body}")
    for t,mod,diff,qs in c["mcqs"]:
        B.append(f"@type: mcq\n@title: {t}\n@module: {mod}\n@difficulty: {diff}\n\n{qblock(qs)}")
    for t,mod,diff,qs in c["quizzes"]:
        B.append(f"@type: quiz\n@title: {t}\n@module: {mod}\n@difficulty: {diff}\n\n{qblock(qs)}")
    for t,mod,dur,qs in [c["mock"]]+c.get("mocks",[]):
        B.append(f"@type: mockTest\n@title: {t}\n@module: {mod}\n@duration: {dur}\n@positive: 1\n@negative: 0.33\n\n{qblock(qs,False)}")
    iq="\n".join(f"Q: {q}\nA: {a}\n" for q,a in c["interview"]).rstrip()
    B.append(f"@type: interviewQuestion\n@module: Interview Questions\n{iq}")
    byMod={}
    for mod,url,title in c["videos"]: byMod.setdefault(mod,[]).append(f"{url} | {title}")
    for mod,ls in byMod.items(): B.append(f"@type: video\n@module: {mod}\n"+"\n".join(ls))
    B.append("@type: resource\n@module: Practice and Reading\n"+"\n".join(f"{u} | {t}" for t,u in c["links"]))
    return "\n\n---\n".join(B)+"\n"
def write(slug,c):
    try:
        m=__import__(slug+"_more").more
        for k in ("notes","mcqs","quizzes","mocks","interview"): c.setdefault(k,[]); c[k]=c[k]+m.get(k,[])
        c["videos"]=c["videos"]+m.get("videos",[]); c["links"]=c["links"]+m.get("links",[])
    except ModuleNotFoundError: pass
    txt=build(c)
    open(f"../course_{slug}.txt","w").write(txt)
    from docx import Document
    d=Document()
    d.add_paragraph(f"PrepGenius AI - course content: {c['title']}  (Admin > Import from document, choose the '{slug}' course)")
    for line in txt.split("\n"):
        if line.strip(): d.add_paragraph(line)
    d.save(f"../PrepGenius_{c['title'].replace(' ','_')}_Content.docx")
    print(slug, len(txt), "chars", sum(1 for l in txt.split('\n') if l.startswith('Q') and '.' in l[:4]), "questions")
yt=lambda i:f"https://www.youtube.com/watch?v={i}"
