"""Builds the resume PDF and its on-page preview. Needs: pip install reportlab pillow, and pdftoppm (poppler).

    python3 scripts/resume.py

The wording is the original resume's. The phone number is left out on purpose, because this file is public.
To add a CGPA, put it in the EDUCATION lines below; nothing is printed while it is unknown.
"""
import pathlib, subprocess, tempfile
from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle as Style
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
PDF = ROOT / 'assets/Hariharasudhan_P_Resume.pdf'
LINKEDIN = 'linkedin.com/in/hariharasudhan-p-b788b5372'

SECTIONS = [
    ('PROFESSIONAL SUMMARY', ['B.Tech Information Technology student with hands-on experience across full-stack web development, applied machine learning, and freelance client work. Comfortable owning a project end-to-end, from React/TypeScript frontends to Node.js and Python backends, with real production deployments. Seeking Software Development internship opportunities.']),
    ('EDUCATION', ['<b>VSB Engineering College</b> — B.Tech, Information Technology', 'Expected Graduation: May 2029']),
    ('TECHNICAL SKILLS', ['<b>Languages:</b> Java, Python, C, C++, JavaScript, TypeScript', '<b>Frontend:</b> React, TypeScript, Tailwind CSS, HTML5, CSS3, Vite, Framer Motion', '<b>Backend:</b> Node.js, Express.js', '<b>Database:</b> MySQL, MongoDB, Supabase', '<b>Tools:</b> Git, GitHub, VS Code, Android Studio, GitHub Copilot']),
    ('EXPERIENCE', ['<b>Full Stack Web Development Intern</b> — Accent Techno Soft', '<b>Software Development Intern</b> — InitZ Technologies']),
    ('PROJECTS', ['<b>The One Blinds Company</b> — Client Website (Freelance)', '<b>Pashu Parichay</b> — Indian Cattle &amp; Buffalo Breed Classifier', '<b>IoT &amp; AI-Enabled Skill Training Equipment Monitoring System</b>', '<b>AI College Enquiry Chatbot</b>']),
    ('LANGUAGES', ['Tamil, English, Telugu, Malayalam, Hindi']),
]

ink, soft = HexColor('#15171c'), HexColor('#4a505c')
name = Style('name', fontName='Helvetica-Bold', fontSize=23, leading=28, textColor=ink)
sub = Style('sub', fontName='Helvetica', fontSize=10.5, leading=15.5, textColor=soft)
head = Style('head', fontName='Helvetica-Bold', fontSize=10.5, leading=14, textColor=ink, spaceBefore=17)
body = Style('body', fontName='Helvetica', fontSize=10.5, leading=16, textColor=ink)
link = lambda url, text: f'<a href="{url}">{text}</a>'

story = [
    Paragraph('HARIHARASUDHAN P', name),
    Paragraph('B.Tech Information Technology (2nd Year) | VSB Engineering College', sub),
    Paragraph('Dharapuram, Tiruppur, Tamil Nadu', sub),
    Paragraph(' | '.join([link('mailto:pvhari41@gmail.com', 'pvhari41@gmail.com'), link('https://github.com/Hari-maker-del', 'github.com/Hari-maker-del'), link(f'https://www.{LINKEDIN}/', LINKEDIN)]), sub),
]
for title, lines in SECTIONS:
    story += [Paragraph(title, head), HRFlowable(width='100%', thickness=0.6, color=HexColor('#b9bec8'), spaceBefore=3, spaceAfter=6)] + [Paragraph(l, body) for l in lines]

# uncompressed, so the tests can read the words in it
SimpleDocTemplate(str(PDF), pagesize=A4, leftMargin=56, rightMargin=56, topMargin=52, bottomMargin=48, pageCompression=0, lang='en',
                  title='Hariharasudhan P - Resume', author='Hariharasudhan P', subject='Resume: B.Tech Information Technology student', creator='scripts/resume.py').build(story)
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['pdftoppm', '-r', '170', '-png', '-singlefile', str(PDF), f'{tmp}/page'], check=True)
    page = Image.open(f'{tmp}/page.png').convert('RGB')
    page.save(ROOT / 'resume.webp', lossless=True, method=6)
print(PDF.stat().st_size, page.size, (ROOT / 'resume.webp').stat().st_size)
