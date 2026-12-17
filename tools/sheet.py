# Puts several screenshots on one sheet. usage: sheet.py out columns width a b c…
import sys; from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(f'shots/{n}.png').convert('RGB') for n in sys.argv[4:]]; h=round(w*I[0].height/I[0].width); S=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for i,x in enumerate(I): S.paste(x.resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
S.save(f'shots/{o}.png')
