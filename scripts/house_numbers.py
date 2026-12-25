"""Generate sets of unique 3-digit house numbers for Santa Through The City."""

import json
from pathlib import Path
import numpy as np

NUM_SETS = 50
MIN_HOUSE_COUNT = 8


def main() -> None:
    script_dir = Path(__file__).resolve().parent
    project_root = script_dir.parent
    output_path = project_root / "src" / "data" / "houseNumbers.json"

    # N = largest house count across all levels (at least 8)
    n = max(MIN_HOUSE_COUNT, 8)
    rng = np.random.default_rng()
    pool = np.arange(100, 1000)

    sets = [
        [int(num) for num in rng.choice(pool, size=n, replace=False)]
        for _ in range(NUM_SETS)
    ]

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(sets, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(sets)} sets of {n} house numbers to {output_path}")


if __name__ == "__main__":
    main()
