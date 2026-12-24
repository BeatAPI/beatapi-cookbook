"""Python entry point for the same Node recipes, with unchanged arguments and exit code."""
from pathlib import Path
import subprocess
import sys

if __name__ == "__main__":
    script = Path(__file__).with_suffix(".mjs")
    sys.exit(subprocess.call(["node", str(script), *sys.argv[1:]]))
