const db = require('../database.js');

async function getRelatedTags(tagId) {
    return new Promise((resolve, reject) => {
        db.all("SELECT * FROM tags where id IN (SELECT target_tag_id FROM tag_relations WHERE source_tag_id = ?)", [tagId], (err, rows) => {
            if (err) {
                reject(err);
            } else {
                resolve(rows);
            }
        });
    });
}

async function createRelation(sourceTagId, targetTagId) {
    try {
        await new Promise((resolve, reject) => {
            db.run(
                'INSERT INTO tag_relations (source_tag_id, target_tag_id) VALUES (?, ?)',
                [sourceTagId, targetTagId],
                function (err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve();
                    }
                }
            );
        });
    }
    catch (error) {
        if (error.message.includes('UNIQUE constraint failed')) {
            console.log(`Tag with ID ${sourceTagId} is already related with tag ID ${targetTagId}`);
            return;
        }
        throw new Error("Error during adding tag relation: " + error.message);
    }
}

async function deleteRelation(sourceTagId, targetTagId) {
    try {
        await new Promise((resolve, reject) => {
            db.run('DELETE FROM tag_relations WHERE source_tag_id = ? AND target_tag_id = ?', [sourceTagId, targetTagId], function (err) {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    } catch (error) {
        throw new Error("Error deleting tag relation: " + error.message);
    }
}

module.exports = { createRelation, getRelatedTags, deleteRelation };