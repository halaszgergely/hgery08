"""python3 tools/jarmugep/gyart.py <kimeneti mappa> [jármű…]"""
import sys, os, glob, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
J = {}
for m in ('szemely', 'teher', 'egyeb'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), m + '.py')): J.update(importlib.import_module(m).JARMU)
for n in sys.argv[2:] or J: J[n](sys.argv[1])
