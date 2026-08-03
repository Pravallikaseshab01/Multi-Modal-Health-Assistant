import sqlite3
conn = sqlite3.connect('cancer_detection.db')
try:
    conn.execute('ALTER TABLE direct_messages ADD COLUMN is_read BOOLEAN DEFAULT 0;')
    conn.commit()
    print("Column added successfully.")
except sqlite3.OperationalError as e:
    print("Migration output:", e)
conn.close()
