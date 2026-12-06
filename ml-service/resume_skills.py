"""Skill extraction + resume/job matching.

Two ideas combined:
  1. A skill lexicon (canonical skill -> spellings) finds which technical skills a job asks for
     and which of them the resume actually mentions.
  2. TF-IDF cosine similarity measures the overall text similarity between resume and job.
"""
import re

from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SKILLS = {
    "Python": ["python"], "Java": ["java"], "JavaScript": ["javascript", "js", "ecmascript"],
    "TypeScript": ["typescript", "ts"], "C++": ["c++", "cpp"], "C#": ["c#", "csharp"],
    "C": ["c programming", "c language"], "Go": ["golang"], "Rust": ["rust"], "Kotlin": ["kotlin"],
    "Swift": ["swift"], "PHP": ["php"], "Ruby": ["ruby"], "SQL": ["sql"], "MySQL": ["mysql"],
    "PostgreSQL": ["postgresql", "postgres"], "MongoDB": ["mongodb", "mongo"], "Redis": ["redis"],
    "SQLite": ["sqlite"], "Firebase": ["firebase"], "Elasticsearch": ["elasticsearch"],
    "Node.js": ["node.js", "nodejs", "node js"], "Express": ["express", "express.js", "expressjs"],
    "React": ["react", "react.js", "reactjs"], "Angular": ["angular"], "Vue": ["vue", "vue.js"],
    "Next.js": ["next.js", "nextjs"], "HTML": ["html", "html5"], "CSS": ["css", "css3"],
    "Tailwind": ["tailwind", "tailwindcss"], "Bootstrap": ["bootstrap"], "Redux": ["redux"],
    "REST APIs": ["rest", "restful", "rest api", "rest apis", "restful api", "restful apis"],
    "GraphQL": ["graphql"], "Django": ["django"], "Flask": ["flask"], "FastAPI": ["fastapi"],
    "Spring Boot": ["spring boot", "springboot", "spring"], "Hibernate": ["hibernate"],
    ".NET": [".net", "dotnet", "asp.net"], "Docker": ["docker"], "Kubernetes": ["kubernetes", "k8s"],
    "AWS": ["aws", "amazon web services"], "Azure": ["azure"], "GCP": ["gcp", "google cloud"],
    "Git": ["git"], "GitHub": ["github"], "CI/CD": ["ci/cd", "cicd", "ci cd", "continuous integration", "continuous delivery"],
    "Jenkins": ["jenkins"], "GitHub Actions": ["github actions"], "Terraform": ["terraform"],
    "Linux": ["linux", "unix"], "DevOps": ["devops"], "Microservices": ["microservices", "microservice"],
    "System Design": ["system design"], "Data Structures": ["data structures", "dsa"],
    "Algorithms": ["algorithms", "algorithm"], "OOP": ["oop", "oops", "object oriented", "object-oriented"],
    "DBMS": ["dbms"], "Operating Systems": ["operating systems", "operating system"],
    "Computer Networks": ["computer networks", "networking"],
    "Machine Learning": ["machine learning", "ml"], "Deep Learning": ["deep learning"],
    "NLP": ["nlp", "natural language processing"], "Computer Vision": ["computer vision", "opencv"],
    "TensorFlow": ["tensorflow"], "PyTorch": ["pytorch"], "scikit-learn": ["scikit-learn", "sklearn", "scikit learn"],
    "Pandas": ["pandas"], "NumPy": ["numpy"], "Data Analysis": ["data analysis", "data analytics"],
    "Power BI": ["power bi", "powerbi"], "Tableau": ["tableau"], "Excel": ["excel", "advanced excel"],
    "Statistics": ["statistics"], "Jest": ["jest"], "JUnit": ["junit"], "Selenium": ["selenium"],
    "Unit Testing": ["unit testing", "unit tests", "unit test", "test driven", "tdd"],
    "Kafka": ["kafka"], "RabbitMQ": ["rabbitmq"], "JWT": ["jwt"], "OAuth": ["oauth", "oauth2"],
    "Agile": ["agile"], "Scrum": ["scrum"], "Jira": ["jira"], "Figma": ["figma"],
    "Android": ["android"], "Flutter": ["flutter"], "React Native": ["react native"],
    "WebSockets": ["websockets", "websocket", "socket.io"], "Postman": ["postman"],
    "Problem Solving": ["problem solving", "problem-solving"], "Communication": ["communication"],
    "Leadership": ["leadership"], "Teamwork": ["teamwork", "collaboration"],
}

_BOUND = r"(?<![A-Za-z0-9+#.])({})(?![A-Za-z0-9+#])"
_PATTERNS = {
    canon: re.compile(_BOUND.format("|".join(re.escape(a) for a in sorted(aliases + [canon.lower()], key=len, reverse=True))), re.I)
    for canon, aliases in SKILLS.items()
}


def find_skills(text: str):
    return {canon for canon, pat in _PATTERNS.items() if pat.search(text)}


_NOISE = {
    "experience", "work", "working", "team", "teams", "ability", "skills", "skill", "required", "preferred",
    "strong", "knowledge", "looking", "candidate", "candidates", "role", "responsibilities", "years", "year",
    "good", "including", "etc", "plus", "excellent", "understanding", "must", "will", "join", "company",
    "job", "position", "opportunity", "requirements", "qualifications", "should", "using", "ideal",
    "familiarity", "proficiency", "related", "based", "new", "great", "hiring", "build", "follow", "write",
}


def _fallback_terms(job: str, limit: int):
    vec = TfidfVectorizer(stop_words=list(ENGLISH_STOP_WORDS | _NOISE), token_pattern=r"(?u)\b[A-Za-z][A-Za-z+#]{2,}\b")
    try:
        m = vec.fit_transform([job])
    except ValueError:
        return []
    names = vec.get_feature_names_out()
    w = m.toarray().ravel()
    return [names[i] for i in w.argsort()[::-1][:limit] if w[i] > 0]


def match(resume: str, job: str):
    # overall text similarity (TF-IDF cosine)
    try:
        vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
        m = vec.fit_transform([job, resume])
        similarity = float(cosine_similarity(m[0], m[1])[0][0])
    except ValueError:
        similarity = 0.0

    wanted = find_skills(job)
    have = find_skills(resume)
    method = "skill-lexicon"
    if len(wanted) >= 3:
        matched = sorted(wanted & have)
        missing = sorted(wanted - have)
    else:  # job description with few known skills: fall back to its top TF-IDF keywords
        method = "tfidf-keywords"
        terms = _fallback_terms(job, 12)
        low = resume.lower()
        matched = [t for t in terms if re.search(r"(?<![a-z0-9])" + re.escape(t) + r"(?![a-z0-9])", low)]
        missing = [t for t in terms if t not in matched]
    total = len(matched) + len(missing)
    return {
        "method": method,
        "coverage": round(100 * len(matched) / total, 1) if total else 0.0,
        "similarity": round(similarity, 3),
        "matched": matched,
        "missing": missing,
        "extra_skills": sorted(have - wanted)[:10],
    }
