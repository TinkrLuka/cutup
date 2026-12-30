#!/usr/bin/env python3
"""Puts the pictures of the cars into game/carlook/pictures and tells the engine to keep them exact, with softer copies: python3 tools/cars/pictures.py <folder>"""
import os, shutil, sys
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', 'carlook', 'pictures'); src = os.path.join(sys.argv[1], 'pictures')
os.makedirs(here, exist_ok=True)
for f in sorted(os.listdir(src)):
    shutil.copyfile(os.path.join(src, f), os.path.join(here, f)); side = os.path.join(here, f + '.import')
    if not os.path.exists(side): open(side, 'w').write('[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[deps]\n\nsource_file="res://carlook/pictures/%s"\n\n[params]\n\ncompress/mode=0\nmipmaps/generate=true\nprocess/fix_alpha_border=false\nprocess/premult_alpha=false\ndetect_3d/compress_to=0\n' % f)
