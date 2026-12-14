import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
from PIL import Image
shots = []
def snap(e, name):
    path = 'shots/%s.png' % name
    e.pg.screenshot(path=path); shots.append(path)
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(800)
    pg = e.pg
    pg.click('#bMenu'); pg.wait_for_timeout(100); snap(e, 'x1_menu')
    pg.click('#menu button:has-text("Copia del plano")'); pg.wait_for_timeout(150); snap(e, 'x2_dlg')
    pg.click('#dlg .bt:has-text("Copiar texto")'); pg.wait_for_timeout(300); snap(e, 'x3_dlg_copy')
    pg.click('#dlg .bt:has-text("Cerrar")'); pg.click('#bMenu'); pg.click('#menu button:has-text("Cómo se usa")'); pg.wait_for_timeout(150); snap(e, 'x4_help')
    e.close()
im = [Image.open(s) for s in shots]
w = sum(i.width for i in im)//2; h = im[0].height//2
sheet = Image.new('RGB', (w, h), 'white'); x = 0
for i in im:
    j = i.resize((i.width//2, i.height//2)); sheet.paste(j, (x, 0)); x += j.width
sheet.save('shots/x_sheet.png'); print(sheet.size)
