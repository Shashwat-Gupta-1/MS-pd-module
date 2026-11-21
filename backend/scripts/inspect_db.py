import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    tables = ['pd_sessions', 'applications', 'applicants', 'officers', 'transcript_segments', 'gap_questions', 'extracted_fields', 'ground_pd_photos', 'officer_pd_scores']
    for t in tables:
        print(f"\n--- TABLE: {t} ---")
        try:
            res = conn.execute(text(f"SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '{t}'"))
            cols = [f"{row[0]} ({row[1]})" for row in res]
            print(", ".join(cols) if cols else "(Table does not exist)")
        except Exception as e:
            print(f"Error checking {t}: {e}")
