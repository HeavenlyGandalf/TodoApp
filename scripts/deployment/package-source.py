"""Create a source-only deployment snapshot; never include local credentials."""
from pathlib import Path
import hashlib
import json
import subprocess
import tempfile
import zipfile

root = Path(__file__).resolve().parents[2]
roots = ['client', 'server', 'packages/contracts', 'scripts']
root_files = ['package.json', 'package-lock.json', 'tsconfig.base.json', '.env.example', 'onreza.toml']
excluded_dirs = {'node_modules', 'dist', 'coverage', '.git', '.aws', '.codex', '.agents', '__pycache__', 'tests'}
selected = [root / name for name in root_files]
for name in roots:
    for file in (root / name).rglob('*'):
        parts = file.relative_to(root).parts
        if (file.is_file() and not file.is_symlink()
                and not excluded_dirs.intersection(parts)
                and not file.name.startswith('.env')
                and not file.name.endswith(('.bak', '.tgz', '.log', '.tsbuildinfo'))
                and '.test.' not in file.name):
            selected.append(file)
selected = sorted(set(selected))
# Compare against generated private passwords without ever printing them.
secrets = []
from urllib.parse import urlparse, unquote
for private_name in ['.env.supabase.local', '.env.onreza.local']:
    private = root / private_name
    if not private.exists():
        continue
    for line in private.read_text().splitlines():
        if line.startswith('#') or '=' not in line:
            continue
        key, value = line.split('=', 1)
        if 'DATABASE_URL' in key:
            password = urlparse(value).password
            if password:
                secrets.append(unquote(password).encode())
        elif key.endswith(('TOKEN', 'PASSWORD', 'SECRET')) and value:
            secrets.append(value.encode())
manifest = {}
for file in selected:
    content = file.read_bytes()
    if any(secret in content for secret in secrets):
        raise RuntimeError('Credential detected in selected source; packaging stopped')
    manifest[str(file.relative_to(root))] = hashlib.sha256(content).hexdigest()
output = Path(tempfile.mkdtemp(prefix='todoapp-onreza-', dir='/private/tmp'))
archive = output / 'TodoApp-source.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as bundle:
    for file in selected:
        bundle.write(file, str(file.relative_to(root)))
head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
metadata = {'baseline_head': head, 'source_state': 'uncommitted snapshot', 'files': manifest,
            'archive_sha256': hashlib.sha256(archive.read_bytes()).hexdigest()}
(output / 'manifest.json').write_text(json.dumps(metadata, indent=2) + '\n')
print(json.dumps({'archive': str(archive), 'manifest': str(output / 'manifest.json'),
                  'files': len(selected), 'sha256': metadata['archive_sha256']}))
