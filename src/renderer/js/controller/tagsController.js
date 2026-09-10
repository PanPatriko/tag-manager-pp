import { i18nModel } from '../model/i18nModel.js';
import { tagsModel, TagType } from '../model/tagsModel.js';

import { tagsView, TagClass } from '../view/tagsView.js';

export const tagsController = {

    async init() {
        tagsView.init();

        await tagsModel.getTagsFromDB();

        this.refreshTagsContainer();

        tagsView.onTagsContainerClick((event) => {
            const tag = tagsView.isTagItem(event.target);
            if (tag) {
                onTagItemClick(tag, TagType.EXPANDED_TAGS, TagClass.TAG_ITEM);
            }
        });

        tagsView.onFileTagsContainerClick((event) => {
            const fileTag = tagsView.isFileTagItem(event.target);
            if (fileTag) {
                onTagItemClick(fileTag, TagType.EXPANDED_FILE_TAGS, TagClass.FILE_TAG_ITEM);
            }
        });

        tagsView.onTagContainerDrop(async (event) => {
            const draggedTagId = parseInt(event.dataTransfer.getData("text/plain"));
            const draggedTag = tagsModel.findTagById(draggedTagId);
            
            let targetTagId = null;
            let targetTag = null;

            const targetTagItem = tagsView.getClosestTagItem(event.target);
            const targetParentLi = tagsView.getClosestParentLi(event.target);

            if (targetTagItem) {
                targetTagId = parseInt(tagsView.getTagItemId(targetTagItem));
            } else if (targetParentLi) {
                targetTagId = parseInt(tagsView.getTagItemId(targetParentLi));
            }

            if (targetTagId) {

                if (draggedTagId === targetTagId) {
                    return;
                }

                targetTag = tagsModel.findTagById(targetTagId);

                if (!tagsModel.isAllowedParentTag(draggedTag, targetTag)) {
                    showPopup(i18nModel.t('alert.notAllowedParentTag'), 'warning');
                    return;
                }
            }

            await tagsModel.updateTag(draggedTag.id, draggedTag.name, targetTagId, draggedTag.color, draggedTag.textColor);

            this.refreshTagsContainer();
        });
    },

    refreshTagsContainer() {
        const tagHierarchy = tagsModel.buildTagHierarchy();

        tagsView.renderTagTree({
            container: tagsView.getTagsContainer(),
            tagHierarchy,
            tagClass: TagClass.TAG_ITEM,
            childrenInitiallyVisible: false
        });

        tagsView.applyExpandedTags(
            tagsModel.getExpandedTags(TagType.EXPANDED_TAGS),
            TagClass.TAG_ITEM
        );
    }
}

function onTagItemClick(tag, tagType, tagItem) {
    const tagId = tagsView.getTagItemId(tag);
    const expandedTags = tagsModel.getExpandedTags(tagType);

    if (tagsView.expandTagItem(tag)) {
        expandedTags.push(tagId);
    } else {
        const index = expandedTags.indexOf(tagId);
        if (index !== -1) expandedTags.splice(index, 1);
    }

    tagsModel.setExpandedTags(tagType, expandedTags);
    tagsView.applyExpandedTags(expandedTags, tagItem)
}
