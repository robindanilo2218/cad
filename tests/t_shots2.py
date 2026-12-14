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
    S = e.S()
    # 1. text tool -> text selected with input at top (coarse pointer)
    e.tool('txt'); snap(e, 'w1_txtool')
    e.tap(300, 800)
    pg.wait_for_timeout(200)
    snap(e, 'w2_txt')
    # 2. wall tool + dim drawn
    e.tool('wall'); e.drag(300, 620, 400, 620); pg.wait_for_timeout(100)
    snap(e, 'w3_wall')
    # 3. menu
    pg.click('#bMenu'); pg.wait_for_timeout(100); snap(e, 'w4_menu')
    e.close()
im = [Image.open(s) for s in shots]
w = sum(i.width for i in im)//2; h = im[0].height//2
sheet = Image.new('RGB', (w, h), 'white'); x = 0
for i in im:
    j = i.resize((i.width//2, i.height//2)); sheet.paste(j, (x, 0)); x += j.width
sheet.save('shots/w_sheet.png'); print(sheet.size)
