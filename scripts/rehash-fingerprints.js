/*
 * Rehash fingerprints in the database to a new version that does not include mtimeMs.
 *
 * Usage (with the application closed): npm run rehash:fingerprints
 *
 */
const crypto = require('crypto');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const SAMPLE_SIZE = 64 * 1024;

function getDatabasePath() {
    const args = process.argv.slice(2);
    const index = args.indexOf('--db');
    const inline = args.find(arg => arg.startsWith('--db='));
    const positionalPath = args.find(arg => !arg.startsWith('-'));

    if (index !== -1 && args[index + 1]) return path.resolve(args[index + 1]);
    if (inline) return path.resolve(inline.slice('--db='.length));
    if (positionalPath) return path.resolve(positionalPath);

    if (process.env.APPDATA) {
        return path.join(process.env.APPDATA, 'tag-manager-pp', 'file_tags.db');
    }

    throw new Error('Missing database path. Pass --db "path/to/file_tags.db".');
}

async function getFastFileFingerprint(filePath, stat = null) {
    const fileStat = stat ?? await fsp.stat(filePath);
    const size = fileStat.size ?? 0;
    const hash = crypto.createHash('sha256');
    const file = await fsp.open(filePath, 'r');

    try {
        hash.update(String(size));
        hash.update(':');

        if (size === 0) return hash.digest('hex');

        const ranges = [
            { start: 0, length: Math.min(SAMPLE_SIZE, size) },
            ...(size > SAMPLE_SIZE
                ? [{ start: Math.max(0, Math.floor((size - SAMPLE_SIZE) / 2)), length: Math.min(SAMPLE_SIZE, size) }]
                : []),
            ...(size > SAMPLE_SIZE * 2
                ? [{ start: Math.max(0, size - SAMPLE_SIZE), length: Math.min(SAMPLE_SIZE, size) }]
                : [])
        ].filter((range, index, ranges) =>
            ranges.findIndex(other => other.start === range.start && other.length === range.length) === index
        );

        for (const { start, length } of ranges) {
            const buffer = Buffer.alloc(length);
            const { bytesRead } = await file.read(buffer, 0, length, start);
            hash.update(buffer.subarray(0, bytesRead));
        }

        return hash.digest('hex');
    } finally {
        await file.close();
    }
}

function openDatabase(dbPath) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE, err => {
            if (err) reject(err);
            else resolve(db);
        });
    });
}

function all(db, sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
    });
}

function run(db, sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, err => err ? reject(err) : resolve());
    });
}

function close(db) {
    return new Promise((resolve, reject) => db.close(err => err ? reject(err) : resolve()));
}

async function main() {
    const dbPath = getDatabasePath();
    const db = await openDatabase(dbPath);
    try {
        const rows = await all(db, 'SELECT id, path FROM files ORDER BY id');
        let successful = 0;
        let failed = 0;

        for (const row of rows) {
            try {
                const fingerprint = await getFastFileFingerprint(row.path);
                await run(db, 'UPDATE files SET fingerprint = ? WHERE id = ?', [fingerprint, row.id]);
                successful++;
                console.log(`[OK] [${row.id}] Rehashed: ${row.path}`);
            } catch (error) {
                failed++;
                console.error(`[ERROR] [${row.id}] ${row.path}: ${error.message}`);
            }
        }

        console.log(`Finished. Successful: ${successful}, errors: ${failed}.`);
    } finally {
        await close(db);
    }
}

main().catch(error => {
    console.error(`Rehash failed: ${error.message}`);
    process.exitCode = 1;
});
