from pathlib import Path
import os
import subprocess

book = Path(__file__).resolve().parent
base_url = '/empirical-research'
public_url = f'https://dagvaame7o.github.io{base_url}'
out = book / '_build' / 'html'

subprocess.run(
    ['npx', '--yes', 'mystmd@1.15.0', 'build', '--html', '--strict'],
    cwd=book,
    env={**os.environ, 'BASE_URL': base_url},
    check=True,
)

script = f'<script async src="{base_url}/reading.js"></script>'
for page in sorted(out.rglob('index.html')):
    html = page.read_text(encoding='utf-8')
    if script not in html:
        html = html.replace('</head>', f'{script}</head>', 1)
        page.write_text(html, encoding='utf-8')

for name in ('sitemap.xml', 'robots.txt'):
    path = out / name
    path.write_text(path.read_text(encoding='utf-8').replace('http://pre.render', public_url), encoding='utf-8')
