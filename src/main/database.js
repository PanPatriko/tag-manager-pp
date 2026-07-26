const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const dbPath = path.join(app.getPath('userData'), 'file_tags.db');

const dbExists = fs.existsSync(dbPath);

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error(err.message);
    } else {
        console.log("Connected to SQLite database");

        db.serialize(() => {
            db.run('PRAGMA foreign_keys = ON');

            if (!dbExists) {
                db.run(`CREATE TABLE "tags" (
                        "id"	INTEGER,
                        "name"	TEXT NOT NULL,
                        "parent_id"	INTEGER,
                        "color"	TEXT,
                        "textcolor"	TEXT,
                        FOREIGN KEY("parent_id") REFERENCES "tags"("id"),
                        PRIMARY KEY("id" AUTOINCREMENT)
                    )`);

                db.run(`CREATE TABLE files (
                        id      INTEGER PRIMARY KEY AUTOINCREMENT,
                        fingerprint TEXT,
                        path    TEXT,
                        name    TEXT NOT NULL,
                        description    TEXT,
                        size    INTEGER,
                        last_modified INTEGER,
                        created_at INTEGER,
                        is_directory INTEGER
                    )`);

                db.run(`CREATE TABLE file_tags (
                        file_id INTEGER,
                        tag_id INTEGER,
                        PRIMARY KEY (file_id, tag_id),
                        FOREIGN KEY(file_id) REFERENCES files(id) ON DELETE CASCADE,
                        FOREIGN KEY(tag_id) REFERENCES tags(id) ON DELETE CASCADE
                    )`);

                db.run(`CREATE TABLE locations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    path TEXT NOT NULL UNIQUE,
                    name TEXT NOT NULL
                )`);

                db.run(`CREATE TABLE tag_relations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    source_tag_id INTEGER NOT NULL,
                    target_tag_id INTEGER NOT NULL,
    
                    UNIQUE(source_tag_id, target_tag_id),
                    FOREIGN KEY (source_tag_id) REFERENCES tags(id) ON DELETE CASCADE,
                    FOREIGN KEY (target_tag_id) REFERENCES tags(id) ON DELETE CASCADE
                )`);

                console.log("Tables created");
            } else { 
                db.run('SELECT description FROM files LIMIT 1', (err) => {
                    if (err && err.message.includes('no such column: description')) {
                        db.run(`ALTER TABLE files ADD COLUMN description TEXT`);
                        console.log('Description column added to files table');
                    }
                });
                
                db.run(`SELECT * FROM tag_relations`, (err) => {
                    if (err && err.message.includes('no such table: tag_relations')) {

                        db.run(`CREATE TABLE IF NOT EXISTS tag_relations (
                            id INTEGER PRIMARY KEY AUTOINCREMENT,
                            source_tag_id INTEGER NOT NULL,
                            target_tag_id INTEGER NOT NULL,
            
                            UNIQUE(source_tag_id, target_tag_id),
                            FOREIGN KEY (source_tag_id) REFERENCES tags(id) ON DELETE CASCADE,
                            FOREIGN KEY (target_tag_id) REFERENCES tags(id) ON DELETE CASCADE
                        )`);
                        console.log('Created tag_relations table');
                    }
                });

                db.all(`PRAGMA foreign_key_list(file_tags)`, (err, rows) => {
                    if (err) {
                        return;
                    }

                    const needsCascade = !rows || rows.length === 0 || rows.some((fk) => fk.on_delete !== 'CASCADE');
                    if (!needsCascade) {
                        return;
                    }

                    db.exec(`
                        BEGIN TRANSACTION;
                        DROP TABLE IF EXISTS file_tags_new;
                        CREATE TABLE file_tags_new (
                            file_id INTEGER,
                            tag_id INTEGER,
                            PRIMARY KEY (file_id, tag_id),
                            FOREIGN KEY(file_id) REFERENCES files(id) ON DELETE CASCADE,
                            FOREIGN KEY(tag_id) REFERENCES tags(id) ON DELETE CASCADE
                        );
                        INSERT INTO file_tags_new(file_id, tag_id)
                            SELECT file_id, tag_id FROM file_tags;
                        DROP TABLE file_tags;
                        ALTER TABLE file_tags_new RENAME TO file_tags;
                        COMMIT;
                    `, (execErr) => {
                        if (execErr) {
                            console.error('Failed to migrate file_tags for ON DELETE CASCADE', execErr.message);
                        } else {
                            console.log('Migrated file_tags to include ON DELETE CASCADE');
                        }
                    });
                });
            }
        });
    }
});

module.exports = db;
