import json

p = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594\.system_generated\logs\transcript.jsonl'
with open(p, 'r', encoding='utf-8') as f:
    for line in f:
        obj = json.loads(line)
        idx = obj.get('step_index', 0)
        if idx >= 3985:
            content = obj.get('content', '')
            if content:
                print(f"{idx}: {obj.get('type')} - {content[:150]}")
            else:
                print(f"{idx}: {obj.get('type')} - (no content, media: {len(obj.get('media', []))})")
