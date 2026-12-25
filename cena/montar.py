"""Monta la app en una carpeta. Sin clave: datos abiertos. Con --clave ARCHIVO: datos y fotos cifrados, para poder alojarla gratis.
uso: montar.py DATOS.json FOTOS/ SALIDA/ [--clave archivo]"""
import gzip, json, os, sys, shutil, base64, pathlib
AQUI = pathlib.Path(__file__).parent; datos, fotos, sal = map(pathlib.Path, sys.argv[1:4]); clave = pathlib.Path(sys.argv[5]).read_text().strip() if len(sys.argv) > 5 else None
if sal.exists() and not clave: shutil.rmtree(sal)
(sal / 'fotos').mkdir(parents=True, exist_ok=True)
for f in ['index.html', 'app.css', 'app.js', 'voz.js', 'sw.js', 'app.webmanifest', 'leaflet.js', 'leaflet.css', 'icono-180.png', 'icono-512.png']: shutil.copy(AQUI / f, sal / f)
shutil.copy(AQUI.parent / 'reservas' / 'mapa.json', sal / 'mapa.json')
if clave:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    from cryptography.hazmat.primitives import hashes
    M = sal / 'modo.json'; s = base64.b64decode(json.loads(M.read_text())['sal']) if M.exists() else os.urandom(16)  # misma clave de una vez para otra
    k = AESGCM(PBKDF2HMAC(hashes.SHA256(), 32, s, 600000).derive(clave.encode()))
    cifra = lambda b: (iv := os.urandom(12)) + k.encrypt(iv, b, None)
    (sal / 'modo.json').write_text(json.dumps({'sal': base64.b64encode(s).decode()})); (sal / 'datos2.bin').write_bytes(cifra(gzip.compress(datos.read_bytes(), 9)))
    for f in fotos.glob('*.webp'):  # las que ya están no cambian
        if not (b := sal / 'fotos' / (f.stem + '.bin')).exists(): b.write_bytes(cifra(f.read_bytes()))
else:
    shutil.copy(datos, sal / 'datos.json')
    F = sorted(fotos.glob('*.webp'), key=lambda f: (not f.stem.endswith('_0'), f.stem)); G = [F[i:i + 24] for i in range(0, len(F), 24)]  # las portadas, juntas y primero
    (sal / 'modo.json').write_text(json.dumps({'sal': '', 'paq': {f.stem: n for n, g in enumerate(G) for f in g}}))
    for n, g in enumerate(G): (sal / 'fotos' / f'p{n}.json').write_text(json.dumps({f.stem: base64.b64encode(f.read_bytes()).decode() for f in g}))
print(sum(1 for _ in sal.rglob('*')), 'archivos', sum(f.stat().st_size for f in sal.rglob('*') if f.is_file()) // 1024, 'KB')
