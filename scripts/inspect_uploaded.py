from PIL import Image
import os

images = [
    ('media_1795884055539_61910c9b.png', 'Image 1'),
    ('media_1795884072403_75f5324d.png', 'Image 2'),
    ('media_1795884072733_5ea35d36.png', 'Image 3'),
    ('media_1795884072839_dece2f45.png', 'Image 4'),
    ('media_1795884073251_3e447e23.png', 'Image 5'),
    ('media_1795884073179_00fe296c.png', 'Image 6'),
    ('media_1795884073231_8c57a4d2.png', 'Image 7'),
    ('media_1795884074618_069e1920.png', 'Image 8'),
    ('media_1795884074212_6173ddfe.png', 'Image 9'),
    ('media_1795884078387_1ec23333.png', 'Image 10'),
    ('media_1795884076966_eb1534d2.jpg', 'Image 11'),
    ('media_1795884077543_e8f06a9a.jpg', 'Image 12'),
    ('media_1795885140778_251edf95.png', 'Image 13'),
    ('media_1795885140930_34f9edd7.png', 'Image 14')
]

base_dir = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594\.user_uploaded'
artifact_dir = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594'

for filename, label in images:
    p = os.path.join(base_dir, filename)
    im = Image.open(p)
    im_copy = im.copy()
    im_copy.thumbnail((300, 300))
    slug_label = label.lower().replace(' ', '_')
    out_path = os.path.join(artifact_dir, f'thumb_{slug_label}.png')
    im_copy.save(out_path)
    print(f'{label} ({filename}): original size={im.size}, mode={im.mode}')
