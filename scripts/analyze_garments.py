import os
from PIL import Image

images = [
    ('media_1795884055539_61910c9b.png', '1: Tee Flat Front'),
    ('media_1795884072403_75f5324d.png', '2: Tee Flat Back'),
    ('media_1795884072733_5ea35d36.png', '3: Longsleeve Flat Front'),
    ('media_1795884072839_dece2f45.png', '4: Longsleeve Flat Back'),
    ('media_1795884073251_3e447e23.png', '5: Shirt Flat Back'),
    ('media_1795884073179_00fe296c.png', '6: Longsleeve Model Side'),
    ('media_1795884073231_8c57a4d2.png', '7: Shirt Model Back'),
    ('media_1795884074618_069e1920.png', '8: Shirt Flat Front'),
    ('media_1795884074212_6173ddfe.png', '9: Shirt Model Front'),
    ('media_1795884078387_1ec23333.png', '10: Longsleeve Flat Angled'),
    ('media_1795884076966_eb1534d2.jpg', '11: Tee Model Back'),
    ('media_1795884077543_e8f06a9a.jpg', '12: Longsleeve Model Back'),
    ('media_1795885140778_251edf95.png', '13: Longsleeve Model Front'),
    ('media_1795885140930_34f9edd7.png', '14: Tee Model Front')
]

base_dir = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594\.user_uploaded'

print("Summary of 14 images:")
for filename, desc in images:
    p = os.path.join(base_dir, filename)
    im = Image.open(p)
    print(f"- {desc}: {filename} ({im.size[0]}x{im.size[1]}, {im.format}, {im.mode})")
