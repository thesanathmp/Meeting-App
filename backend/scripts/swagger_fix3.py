from pathlib import Path
import re

base = Path(__file__).resolve().parents[1] / 'src' / 'routes'
pattern = re.compile(r'(\*\s*- name: .*\n\*\s{3})(description:)', flags=re.MULTILINE)
for p in base.glob('*.ts'):
    text = p.read_text(encoding='utf-8')
    if pattern.search(text):
        text = pattern.sub(r'\1    \2', text)
        p.write_text(text, encoding='utf-8')
        print('updated', p)
