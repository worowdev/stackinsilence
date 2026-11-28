import cv2
import numpy as np
import os

images = [
    'media_1795884076966_eb1534d2.jpg',
    'media_1795884077543_e8f06a9a.jpg'
]

base_dir = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594\.user_uploaded'
artifact_dir = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594'

for img_name in images:
    p = os.path.join(base_dir, img_name)
    bgr = cv2.imread(p)
    h, w = bgr.shape[:2]
    
    # Create mask for floodFill (h+2, w+2)
    mask = np.zeros((h+2, w+2), np.uint8)
    
    # Seeds: all 4 corners and top/left/right border points
    seeds = [(0, 0), (w-1, 0), (0, h-1), (w-1, h-1), (w//2, 0), (0, h//2), (w-1, h//2)]
    
    # FloodFill background with a tolerance
    filled = bgr.copy()
    diff = (18, 18, 18)
    for seed in seeds:
        if mask[seed[1]+1, seed[0]+1] == 0:
            cv2.floodFill(filled, mask, seed, (255, 0, 255), diff, diff, flags=4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY)
    
    bg_mask = mask[1:h+1, 1:w+1] == 255
    
    # Smooth mask edges slightly with Gaussian blur
    alpha = np.where(bg_mask, 0, 255).astype(np.uint8)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    
    rgba = cv2.cvtColor(bgr, cv2.COLOR_BGR2BGRA)
    rgba[:, :, 3] = alpha
    
    clean_name = img_name.replace('.jpg', '.png')
    out_path = os.path.join(artifact_dir, f'nobg_{clean_name}')
    cv2.imwrite(out_path, rgba)
    print(f'Processed {img_name} -> nobg saved at {out_path}')
