import numpy as np
from PIL import Image
L=lambda f,s:np.asarray(Image.open(f).convert('RGB').resize((s,s),Image.LANCZOS),np.float32)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055)
