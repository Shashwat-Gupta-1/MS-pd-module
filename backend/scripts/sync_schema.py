import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.database import engine, Base
import app.models # imports all models into Base.metadata
from sqlalchemy import text

with engine.connect() as conn:
    # First, let's check missing columns across all tables in metadata
    for table_name, table in Base.metadata.tables.items():
        # Get existing columns in Postgres
        res = conn.execute(text(f"SELECT column_name FROM information_schema.columns WHERE table_name = '{table_name}'"))
        existing_cols = {row[0] for row in res}
        if not existing_cols:
            print(f"Table '{table_name}' does not exist in DB yet.")
            continue
        
        missing = []
        for col in table.columns:
            if col.name not in existing_cols:
                missing.append(col)
        
        if missing:
            print(f"\nTable '{table_name}' is missing columns:")
            for col in missing:
                col_type = col.type.compile(engine.dialect)
                nullable = "NULL" if col.nullable else "NOT NULL"
                default_str = ""
                if col.server_default is not None:
                    default_str = f" DEFAULT {col.server_default.arg}"
                elif col.default is not None and not callable(col.default.arg):
                    default_str = f" DEFAULT {col.default.arg!r}"
                
                # For safety, add nullable with default
                alter_stmt = f"ALTER TABLE {table_name} ADD COLUMN IF NOT EXISTS {col.name} {col_type}"
                if default_str:
                    alter_stmt += default_str
                print(f"  SQL: {alter_stmt};")
                try:
                    conn.execute(text(alter_stmt))
                    conn.commit()
                    print(f"  --> Added column {col.name} successfully.")
                except Exception as e:
                    conn.rollback()
                    print(f"  --> Failed to add column {col.name}: {e}")
        else:
            print(f"Table '{table_name}': OK (all {len(table.columns)} columns present).")
