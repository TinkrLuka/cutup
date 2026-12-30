#!/usr/bin/env python3
"""Like tools/unseen.py, but starts any scene of the project: nothing shows up on the screen, no sound is played.
python3 tools/cars/unseen.py res://carlook/test/look.tscn [--project game] [--size 1470x870] [--limit 60] -- <arguments for the game>
The game itself has to save its pictures (get_viewport().get_texture().get_image().save_png) and quit."""
import argparse, os, socket, subprocess, sys, threading
p = argparse.ArgumentParser(); p.add_argument('scene'); p.add_argument('--project', default=os.path.join(os.path.dirname(__file__), '..', '..', 'game')); p.add_argument('--size', default='1470x870'); p.add_argument('--limit', type=float, default=60); p.add_argument('rest', nargs='*')
a = p.parse_args()
# this mode is meant for the game panel of the Godot editor and wants somebody to talk to: this is a listener that ignores everything
s = socket.socket(); s.bind(('127.0.0.1', 0)); s.listen(1)
def listen():
    try:
        c, _ = s.accept()
        while c.recv(65536): pass
    except OSError: pass
threading.Thread(target=listen, daemon=True).start()
cmd = ['/Applications/Godot.app/Contents/MacOS/Godot', '--embedded', '--wid', '1', '--editor-pid', str(os.getpid()), '--remote-debug', f'tcp://127.0.0.1:{s.getsockname()[1]}', '--ignore-error-breaks', '--audio-driver', 'Dummy', '--path', os.path.abspath(a.project), '--resolution', a.size, a.scene, '--'] + a.rest
g = subprocess.Popen(cmd)
try: sys.exit(g.wait(a.limit))
except subprocess.TimeoutExpired: g.kill(); print('stopped after', a.limit, 's'); sys.exit(1)
