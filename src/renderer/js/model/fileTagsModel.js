import { Tag, tagsModel } from './tagsModel.js'

export const fileTagsModel = { 
    
    async addFileTag(fileId, tagId, visited = new Set()) { 
        if (!tagId || visited.has(tagId)) return;
        visited.add(tagId);

        const added = await window.api.addFileTag(fileId, tagId);
        if (added === false) return;

        const relatedTags = await tagsModel.getRelatedTags(tagId);
        for (const tag of relatedTags) {
            await this.addFileTag(fileId, tag.id, visited);
        }
    },

    async getFileTags(fileId) { 
        const tags = await window.api.getFileTags(fileId);
        const fileTags = tags.map(record => new Tag(record));
        return fileTags;
    }, 

    async deleteFileTag(fileId, tagId) {
        await window.api.deleteFileTag(fileId, tagId);
    }
}