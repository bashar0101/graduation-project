"""Container start: build the recipe index once if it is missing, then start the API."""
import os
import subprocess
import sys
from pathlib import Path

artifacts = Path(os.environ.get("ARTIFACTS_DIR", "/artifacts"))
data = Path(os.environ.get("DATA_DIR", "/data"))

if not (artifacts / "cards.parquet").exists():
    print(f"No recipe index in {artifacts}: building it from {data} (first start only, a few minutes)...",
          flush=True)
    cmd = [sys.executable, "build_index.py", "--data-dir", str(data), "--out", str(artifacts)]
    if os.environ.get("BUILD_LIMIT"):
        cmd += ["--limit", os.environ["BUILD_LIMIT"]]
    result = subprocess.run(cmd)
    if result.returncode != 0:
        sys.exit(result.returncode)

os.execv(sys.executable, [sys.executable, "app.py"])
