from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
with ZipFile('base.apk','a',compression=ZIP_DEFLATED,compresslevel=3) as z:
 z.write('dex/classes.dex','classes.dex')
 for p in Path('assets').rglob('*'):
  if p.is_file():z.write(p,p.as_posix())

