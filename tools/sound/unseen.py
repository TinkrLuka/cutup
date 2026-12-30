#!/usr/bin/env python3
"""tools/unseen.py (no window, no sound) for one script of the project instead of the whole game.
python3 tools/sound/unseen.py res://some/script.gd [--size ...] [--limit ...] -- <arguments>"""
import os, runpy, subprocess, sys
script = sys.argv.pop(1); start = subprocess.Popen
def popen(cmd, *a, **k):
    if '--embedded' in cmd: i = cmd.index('--path'); cmd = cmd[:i] + ['-s', script] + cmd[i:]
    return start(cmd, *a, **k)
subprocess.Popen = popen
sys.argv[0] = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'unseen.py')
runpy.run_path(sys.argv[0], run_name='__main__')
