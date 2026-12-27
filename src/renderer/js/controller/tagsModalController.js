import { i18nModel } from "../model/i18nModel.js";
import { modalModel, ModalMode, TagModalState } from '../model/modalModel.js';
import { settingsModel } from '../model/settingsModel.js';
import { tagsModel } from '../model/tagsModel.js';

import { tagsModalView } from '../view/tagsModalView.js';
import { tagsView } from '../view/tagsView.js';

import { tagsController } from './tagsController.js';

import { highlightText } from '../utils.js';

export const tagsModalController = {

    init() {
        tagsModalView.init();

        tagsView.onAddTagClick(async () => { await this.openNewTagModal(); })
        tagsModalView.onCancelClick(closeModal);

        tagsModalView.onOkClick(saveTag);

        tagsModalView.onParentTagClick((event) => {
            const tagLabel = tagsModalView.getClosestParentTagLabel(event.target);
            if (!tagLabel) return;
            modalModel.selectedParentTag = null;
            tagsModalView.clearParentTag();
        });

        tagsModalView.onParentTagNameInput(() => {
            const query = tagsModalView.getParentTagNameValue();
            if (query.length > 0) {
                searchParentTag(query);
            } else {
                tagsModalView.hideParentSuggestions();
            }
        });

        tagsModalView.onParentTagNameFocus(() => {
            const query = tagsModalView.getParentTagNameValue();
            if (query.length > 0) {
                tagsModalView.showParentSuggestions();
            }
        });

        tagsModalView.onParentTagNameBlur(() => {
            setTimeout(() => {
                tagsModalView.hideParentSuggestions();
            }, 200);
        });

        tagsModalView.onRelatedTagNameInput(() => {
            const query = tagsModalView.getRelatedTagNameValue();
            if (query.length > 0) {
                searchRelatedTags(query);
            } else {
                tagsModalView.hideRelatedTagsSuggestions();
            }
        });

        tagsModalView.onRelatedTagNameFocus(() => {
            const query = tagsModalView.getRelatedTagNameValue();
            if (query.length > 0) {
                tagsModalView.showRelatedTagsSuggestions();
            }
        });

        tagsModalView.onRelatedTagNameBlur(() => {
            setTimeout(() => {
                tagsModalView.hideRelatedTagsSuggestions();
            }, 200);
        });

        tagsModalView.onRelatedTagsContainerClick((event) => {
            const target = event.target;
            if (tagsModalView.isRelatedTagClicked(target)) {
                modalModel.removeRelatedTagId(parseInt(target.dataset.id));
                tagsModalView.removeRelatedTag(target);
            }
        });
    },

    async openNewTagModal(parentTag) {
        await openTagModal({ mode: ModalMode.NEW, parentTag });
    },

    async openEditTagModal(tag) {
        await openTagModal({ mode: ModalMode.EDIT, tag });
    }

}

function closeModal() {
    modalModel.tagToEdit = null;
    modalModel.selectedParentTag = null;
    modalModel.relatedTagIds = [];
    modalModel.deletedRelatedTagIds = [];
    tagsModalView.closeModal();
}

async function saveTag() {
    const tagName = tagsModalView.getTagNameValue();
    const tagNames = tagName.trim().split(',').map(tag => tag.trim());

    if (tagNames.length === 0 || tagNames[0] === '') {
        showPopup(i18nModel.t('alert.emptyTagName'), 'warning');
        return;
    }

    const color = tagsModalView.getTagColorValue();
    const textColor = tagsModalView.getTagTextColorValue();
    const parentId = modalModel.selectedParentTag ? modalModel.selectedParentTag.id : null;

    if (modalModel.modalMode === ModalMode.EDIT) {
        await tagsModel.updateTag(modalModel.tagToEdit.id, tagName, parentId, color, textColor);
        await createTagRelations(modalModel.tagToEdit.id);
        await deleteTagRelations(modalModel.tagToEdit.id);
    } else if (modalModel.modalMode === ModalMode.NEW) {
        for (const tagName of tagNames) {
            const newTag = await tagsModel.createTag(tagName, parentId, color, textColor);
            await createTagRelations(newTag.id);
        }
    } else {
        console.error('saveTag: Unknown modal mode:', modalModel.modalMode);
    }

    tagsController.refreshTagsContainer();
    closeModal();
}

function handleParentTagSelection(tag, hierarchy) {
    if (!tagsModel.isAllowedParentTag(modalModel.tagToEdit, tag)) {
        showPopup(i18nModel.t('alert.notAllowedParentTag'), 'warning');
        return;
    }

    modalModel.selectedParentTag = tag;
    tagsModalView.clearParentTag();
    tagsModalView.setSelectedParentTag(hierarchy);
    tagsModalView.hideParentSuggestions();
}

function handleRelatedTagSelection(tag) {
    if (modalModel.canAddRelatedTag(tag.id)) {
        modalModel.addRelatedTagId(tag.id)
        tag.hierarchy = tagsModel.buildSingleTagHierarchy(tag);
        tagsModalView.addRelatedTag(tag);
    }
    tagsModalView.clearRelatedTagName();
}

function searchParentTag(query) {
    let tags = tagsModel.searchTags(query, settingsModel.tagModalMode);
    tags = tagsModel.filterAllowedParentTags(tags);

    tagsModalView.clearParentSuggestions();

    if (tags.length === 0) {
        tagsModalView.hideParentSuggestions();
        return;
    }

    tagsModalView.showParentSuggestions();

    tags.forEach(tag => {
        const hierarchy = tagsModel.buildSingleTagHierarchy(tag);
        const li = tagsModalView.renderParentSuggestion(hierarchy);

        li.addEventListener('click', () => handleParentTagSelection(tag, hierarchy));
    });

    highlightText(query, 'parent-suggestions', 'li span:last-child');
}

function searchRelatedTags(query) {
    let tags = tagsModel.searchTags(query, settingsModel.tagModalMode);

    tagsModalView.clearRelatedTagsSuggestions();

    if (tags.length === 0) {
        tagsModalView.hideRelatedTagsSuggestions();
        return;
    }

    tagsModalView.showRelatedTagsSuggestions();

    tags.forEach(tag => {
        const hierarchy = tagsModel.buildSingleTagHierarchy(tag);
        const li = tagsModalView.renderRelatedTagsSuggestion(hierarchy);

        li.addEventListener('click', () => handleRelatedTagSelection(tag));
    });

    highlightText(query, 'related-tag-suggestions', 'li span:last-child');
}

async function openTagModal({ mode, tag = null, parentTag = null }) {
    modalModel.modalMode = mode;
    modalModel.relatedTagIds = [];

    let title, tagName, tagColor, tagTextColor, tagHierarchy, relatedTags = [];

    if (mode === ModalMode.NEW) {
        modalModel.selectedParentTag = parentTag;

        title = i18nModel.t('modal.tag.add');
        if(parentTag) {
            tagHierarchy = tagsModel.buildSingleTagHierarchy(parentTag);
            tagColor = parentTag.color;
            tagTextColor = parentTag.textColor;
            relatedTags = await tagsModel.getRelatedTags(parentTag.id);
            relatedTags.forEach(tag => modalModel.addRelatedTagId(tag.id));
                
        } else {
            tagHierarchy = null;
            tagColor = settingsModel.defTagBgColor;
            tagTextColor = settingsModel.defTagTextColor;
        }
    }

    if (mode === ModalMode.EDIT) {
        modalModel.tagToEdit = tag;
        const parent = tagsModel.findTagById(tag.parentId);
        modalModel.selectedParentTag = parent;

        title = i18nModel.t('modal.tag.edit');
        tagName = tag.name;
        tagColor = tag.color;
        tagTextColor = tag.textColor;
        tagHierarchy = parent ? tagsModel.buildSingleTagHierarchy(parent) : null;
        relatedTags = await tagsModel.getRelatedTags(tag.id);
        relatedTags.forEach(tag => modalModel.addRelatedTagId(tag.id));
    }

    relatedTags.forEach(tag => {
        tag.hierarchy = tagsModel.buildSingleTagHierarchy(tag);
    });

    const tagModalState = new TagModalState({ title, tagName, tagColor, tagTextColor, tagHierarchy, relatedTags });
    tagsModalView.openModal(tagModalState);
}

async function createTagRelations(tagId) {
    for (const relatedTagId of modalModel.relatedTagIds) {
        try {
            await tagsModel.createTagRelation(tagId, relatedTagId);
        } catch (error) {
            console.error('createTagRelations: error creating relation', error);
        }
    }
}

async function deleteTagRelations(tagId) {
    for (const relatedTagId of modalModel.deletedRelatedTagIds) {
        try {
            await tagsModel.deleteTagRelation(tagId, relatedTagId);
        } catch (error) {
            console.error('deleteTagRelations: error deleting relation', error);
        }
    }
}
