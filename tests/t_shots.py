import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
from PIL import Image
shots = []
def snap(e, name):
    path = 'shots/%s.png' % name
    e.pg.screenshot(path=path); shots.append(path)
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900)
    pg = e.pg
    S = e.S(); N = S['nodes']
    t = [s for s in S['syms'] if s['t']=='t120'][0]
    # center on T1 region
    pg.evaluate("(()=>{})()")
    e.tap(t['x'], t['y']); snap(e, 'v1_sym')
    # select a wall: left outer wall w18 (n1->n5) at x=156, y between 182..582; window v31 off 166 len 182 -> y 348..530; choose y=240
    e.tap(156, 240); snap(e, 'v2_wall')
    # window
    e.tap(156, 440); snap(e, 'v3_win')
    e.close()
im = [Image.open(s) for s in shots]
w = sum(i.width for i in im)//2; h = im[0].height//2
sheet = Image.new('RGB', (w, h), 'white'); x = 0
for i in im:
    j = i.resize((i.width//2, i.height//2)); sheet.paste(j, (x, 0)); x += j.width
sheet.save('shots/v_sheet1.png')
print(sheet.size)
