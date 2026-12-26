import sys;sys.path[:0]=['/home/claude/model3d','/home/claude/model3d/v3']
import bpy
src=open('/home/claude/model3d/v3/make.py').read();src=src[src.index('STYLE='):].replace("STYLE=sys.argv[1];VIEW=sys.argv[2];OUT=sys.argv[3];","STYLE='real';").replace("Q=int(sys.argv[4]) if len(sys.argv)>4 else 32;SC=float(sys.argv[5]) if len(sys.argv)>5 else .5","")
import cv2,bmesh,numpy as np,math,os,random,time
from mathutils import Vector
from human import *
HAIRHEX='#0b0806'
src=src[:src.index("exec(open('v2/parts.py')")]
exec(src)
for f in('parts','hair','face','extra','render','modes'):exec(compile(open(f'/home/claude/model3d/v3/{f}.py').read(),f,'exec'))
