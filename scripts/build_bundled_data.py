"""Build data/bundled/: the small dataset files committed to git.

The full CSVs (~690 MB) are too big for git and free hosting, so the
deployed site ships, per built-in dataset:
  <id>_sample.csv   the first SAMPLE_ROWS rows (same columns)
  <id>_meta.json    {"rows": <row count of the FULL file>}
plus paysim_summary.json (whole-file PaySim totals).

Run from the project root after changing the raw data:
    python scripts/build_bundled_data.py
"""

import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from dataset_intelligence.builtin_datasets import BUILTIN_DATASETS  # noqa: E402
from dataset_intelligence import paysim_summary  # noqa: E402

SAMPLE_ROWS = 1000
OUT = ROOT / "data" / "bundled"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for dataset_id, info in BUILTIN_DATASETS.items():
        source = info["file"]
        if not source.is_file():
            print(f"skip {dataset_id}: {source} not found")
            continue
        rows = 0
        sample = OUT / f"{dataset_id}_sample.csv"
        with source.open("rb") as src, sample.open("wb") as dst:
            for i, line in enumerate(src):
                if i <= SAMPLE_ROWS:  # header + SAMPLE_ROWS rows
                    dst.write(line)
                rows += 1
        rows -= 1  # header
        (OUT / f"{dataset_id}_meta.json").write_text(json.dumps({"rows": rows}), encoding="utf-8")
        print(f"{dataset_id}: {rows:,} rows, sample {sample.stat().st_size / 1024:.0f} KB")

    summary = paysim_summary.get_summary()
    if summary is not None:
        shutil.copyfile(paysim_summary.CACHE, OUT / "paysim_summary.json")
        print("paysim_summary.json copied")


if __name__ == "__main__":
    main()
