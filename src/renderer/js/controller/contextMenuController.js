import { filesModel } from "../model/filesModel.js";
import { fileTagsModel } from "../model/fileTagsModel.js";
import { i18nModel } from '../model/i18nModel.js';
import { locationsModel } from '../model/locationsModel.js';
import { TagOperation } from '../model/searchModel.js';
import { tagsModel } from "../model/tagsModel.js";

import { contextMenuView } from '../view/contextMenuView.js';
import { filesView } from "../view/filesView.js";

import { filePreviewController } from "./filePreviewController.js";
import { fileTagsModalController } from "./fileTagsModalController.js";
import { locationModalController } from "./locationModalController.js"
import { locationsController } from "./locationsController.js";
import { paginationController } from "./paginationController.js";
import { previewTabController } from "./previewTabController.js";
import { addTag } from "./searchController.js";
import { tagsController } from "./tagsController.js";
import { tagsModalController } from "./tagsModalController.js";

export const contextMenuController = {

    initPreviewTab() {
        window.openFileLocation = this.openFileLocation;
        window.openFileExt = this.openFileExt;

        document.addEventListener('contextmenu', (event) => {
            const target = event.target;
            let items = [];

            if (target.closest('.file-preview-image')) {
                items = [
                    { type: 'button', label: i18nModel.t('contextMenu.openExt'), onClick: () => openFileExt(previewTabController.file.path) },
                    { type: 'button', label: i18nModel.t('contextMenu.openFileLocation'), onClick: () => openFileLocation(previewTabController.file.path) },
                ];
            }

            if (target.closest('.file-preview-video')) {
                const vid = document.querySelector('#file-preview > *');
                items = [
                    { type: 'button', label: i18nModel.t('contextMenu.openExt'), onClick: () => openFileExt(previewTabController.file.path) },
                    { type: 'button', label: i18nModel.t('contextMenu.openFileLocation'), onClick: () => openFileLocation(previewTabController.file.path) },
                    { type: 'checkbox', label: i18nModel.t('contextMenu.vidRepeat'), checked: vid.loop, onchange: repeatCheckboxOnChange },
                    { type: 'checkbox', label: i18nModel.t('contextMenu.vidShowControls'), checked: vid.controls, onchange: controlsCheckboxOnChange }
                ];
            }

            if (items.length > 0) {
                event.preventDefault();
                contextMenuView.showMenu(event.pageX, event.pageY, items);
            }
        });
        document.addEventListener('click', contextMenuView.hideMenu); 
    },

    init() {

        window.editTag = editTag;
        window.addChildTag = addChildTag;
        window.confirmDeleteTag = confirmDeleteTag;
        window.confirmDeleteFileTag = confirmDeleteFileTag;

        window.addTagFile = addTagFile;
        window.copyTags = this.copyTags;
        window.pasteTags = this.pasteTags;
        window.openFileNewTab = this.openFileNewTab
        window.openFileExt = this.openFileExt;
        window.openFileLocation = this.openFileLocation;
        window.confirmDeleteFile = this.confirmDeleteFile;

        window.editLocation = editLocation;
        window.confirmDeleteLocation = confirmDeleteLocation;

        document.addEventListener('contextmenu', async (event) => {
            const target = event.target;
            const id = parseInt(target.dataset.id);
            let items = [];

            if (target.closest('.tag-item')) {
                const tag = tagsModel.findTagById(id);

                const buttonData = [
                    { operation: TagOperation.AND, title: i18nModel.t(`header.${TagOperation.AND.name}Btn`), onClick: () => addTag(tag, TagOperation.AND) },
                    { operation: TagOperation.OR, title: i18nModel.t(`header.${TagOperation.OR.name}Btn`), onClick: () => addTag(tag, TagOperation.OR) },
                    { operation: TagOperation.NOT, title: i18nModel.t(`header.${TagOperation.NOT.name}Btn`), onClick: () => addTag(tag, TagOperation.NOT) }
                ];

                items = [
                    { type: 'button', label: i18nModel.t('contextMenu.addChildTag'), onClick: () => addChildTag(id) },
                    { type: 'button', label: i18nModel.t('contextMenu.edit'), onClick: () => editTag(id) },
                    { type: 'button', label: i18nModel.t('contextMenu.delete'), onClick: () => confirmDeleteTag(id) },
                    { type: 'search-suggestion', data: buttonData }
                ];
            }

            if (target.closest('.file-tag-item')) {
                const tag = tagsModel.findTagById(id);

                const buttonData = [
                    { operation: TagOperation.AND, title: i18nModel.t(`header.${TagOperation.AND.name}Btn`), onClick: () => addTag(tag, TagOperation.AND) },
                    { operation: TagOperation.OR, title: i18nModel.t(`header.${TagOperation.OR.name}Btn`), onClick: () => addTag(tag, TagOperation.OR) },
                    { operation: TagOperation.NOT, title: i18nModel.t(`header.${TagOperation.NOT.name}Btn`), onClick: () => addTag(tag, TagOperation.NOT) }
                ];

                items = [
                    { type: 'button', label: i18nModel.t('contextMenu.edit'), onClick: () => editTag(id) },
                    { type: 'button', label: i18nModel.t('contextMenu.delete'), onClick: () => confirmDeleteFileTag(id) },
                    { type: 'search-suggestion', data: buttonData }
                ];
            }

            if (target.closest('.loc-item')) {
                items = [
                    { type: 'button', label: i18nModel.t('contextMenu.edit'), onClick: () => editLocation(id) },
                    { type: 'button', label: i18nModel.t('contextMenu.delete'), onClick: () => confirmDeleteLocation(id) }
                ];
            }

            const fileContainer = event.target.closest('.file-container');
            if (fileContainer) {

                filesView.setContainerSelected(fileContainer, true);
                const path = fileContainer.dataset.path
                const file = filesModel.getFileByPath(path);
                const id = file.id;

                filesModel.selectFileByPath(path);

                if (filesModel.currentPreviewFile != file) {
                    filesModel.currentPreviewFile = file;

                    await filePreviewController.renderFileInfo(file);
                    await filePreviewController.renderFilePreview(file);
                }

                paginationController.updateSelectedFileCount();

                previewTabController.sendPostMessage('update-preview', { file: file });

                items = [
                    { type: 'button', label: i18nModel.t('contextMenu.editFileTags'), onClick: () => addTagFile() },
                    { type: 'button', label: i18nModel.t('contextMenu.copyTags'), onClick: () => copyTags(id) },
                    { type: 'button', label: i18nModel.t('contextMenu.pasteTags'), onClick: () => pasteTags() },
                    { type: 'button', label: i18nModel.t('contextMenu.openNewTab'), onClick: () => openFileNewTab() },
                    { type: 'button', label: i18nModel.t('contextMenu.openExt'), onClick: () => openFileExt(path) },
                    { type: 'button', label: i18nModel.t('contextMenu.openFileLocation'), onClick: () => openFileLocation(path) },
                    { type: 'button', label: i18nModel.t('contextMenu.deleteFileDB'), onClick: () => confirmDeleteFile() }
                ];
            }

            if (target.closest('.file-preview-image')) {
                items = [
                    { type: 'button', label: i18nModel.t('contextMenu.openNewTab'), onClick: () => openFileNewTab() },
                    { type: 'button', label: i18nModel.t('contextMenu.openExt'), onClick: () => openFileExt(filesModel.currentPreviewFile.path) },
                    { type: 'button', label: i18nModel.t('contextMenu.openFileLocation'), onClick: () => openFileLocation(filesModel.currentPreviewFile.path) },
                ];
            }

            if (target.closest('.file-preview-video')) {
                const vid = document.querySelector('#file-preview > *');
                items = [
                    { type: 'button', label: i18nModel.t('contextMenu.openNewTab'), onClick: () => openFileNewTab() },
                    { type: 'button', label: i18nModel.t('contextMenu.openExt'), onClick: () => openFileExt(filesModel.currentPreviewFile.path) },
                    { type: 'button', label: i18nModel.t('contextMenu.openFileLocation'), onClick: () => openFileLocation(filesModel.currentPreviewFile.path) },
                    { type: 'checkbox', label: i18nModel.t('contextMenu.vidRepeat'), checked: vid.loop, onchange: repeatCheckboxOnChange },
                    { type: 'checkbox', label: i18nModel.t('contextMenu.vidShowControls'), checked: vid.controls, onchange: controlsCheckboxOnChange }
                ];
            }

            if (items.length > 0) {
                event.preventDefault();
                contextMenuView.showMenu(event.pageX, event.pageY, items);
            }
        });
        document.addEventListener('click', contextMenuView.hideMenu);
    },

    async copyTags(id) {
        try {
            const tags = await fileTagsModel.getFileTags(id);
            if (tags.length > 0) {
                tagsModel.copiedTags = tags;
            } else {
                showPopup(i18nModel.t('alert.noFileTags'), 'warning');
            }
        } catch (error) {
            console.error('copyTags: Error fetching tags:', error);
            showPopup(i18nModel.t('alert.fetchingTagsErr'), 'warning');
        }
    },

    async pasteTags() {
        const selectedFiles = filesModel.getSelectedFiles();

        if (selectedFiles.length === 0) {
            showPopup(i18nModel.t('alert.noFilesSelected'), 'warning');
            return;
        }

        if (tagsModel.copiedTags === null || tagsModel.copiedTags.length === 0) {
            showPopup(i18nModel.t('alert.noCopiedTags'), 'warning');
            return;
        }

        for (const file of selectedFiles) {
            let fileId = file.id;

            if (fileId === 'null' || !fileId) {
                const createdFile = await filesModel.addFileToDB(file);
                filesView.addIdToContainer(createdFile);
                fileId = createdFile.id;
            }

            for (const tag of tagsModel.copiedTags) {
                try {
                    await fileTagsModel.addFileTag(fileId, tag.id);
                } catch (error) {
                    console.error('pasteTags: error addFileTag',error);
                }
            }
        }

        await filePreviewController.renderFileInfo(filesModel.currentPreviewFile);
    },

    async confirmDeleteFile() {
        const result = await showPopup(i18nModel.t('alert.confirm.deleteFile'),
            'question', true);

        if (result.isConfirmed) {
            const selectedFiles = filesModel.getSelectedFiles();

            for (const file of selectedFiles) {
                if (file.id === 'null' || !file.id) continue;
                filesView.removeIdFromContainer(file.id);
                await filesModel.deleteFile(file.id);
            }
            await filePreviewController.renderFileInfo(filesModel.currentPreviewFile);
        }
    },

    async openFileExt(path) {
        window.api.openExt(path);
    },

    async openFileLocation(path) {
        window.api.openExplorer(path);
    },

    openFileNewTab() {
        if (!filesModel.currentPreviewFile) return;

        sessionStorage.setItem('previewFile', JSON.stringify(filesModel.currentPreviewFile));
        previewTabController.openTab("preview.html", filesModel.currentPreviewFile);
    },
}

async function editTag(id) {
    const tag = tagsModel.findTagById(id);
    if (tag) {
        tagsModalController.openEditTagModal(tag);
    } else {
        console.warn('Tag not found:', id);
    }
}

async function addChildTag(id) {
    const tag = tagsModel.findTagById(id);
    if (tag) {
        tagsModalController.openNewTagModal(tag);
    } else {
        console.warn('Tag not found:', id);
    }
}

async function confirmDeleteTag(id) {
    const result = await showPopup(i18nModel.t('alert.confirm.deleteTag'),
        'question', true);

    if (result.isConfirmed) {
        await tagsModel.deleteTag(id);
        tagsController.refreshTagsContainer();
    }
}

async function addTagFile() {
    fileTagsModalController.openFileTagsModal();
}

async function confirmDeleteFileTag(id) {
    const result = await showPopup(i18nModel.t('alert.confirm.deleteTag'),
        'question', true);

    if (result.isConfirmed) {
        await fileTagsModel.deleteFileTag(filesModel.currentPreviewFile.id, id);
        await filePreviewController.renderFileInfo(filesModel.currentPreviewFile);
    }
}

async function editLocation(id) {
    const location = locationsModel.findLocationById(id);
    if (location) {
        locationModalController.openLocationModal(location);
    } else {
        console.warn('Location not found:', id);
    }
}

async function confirmDeleteLocation(id) {
    const result = await showPopup(i18nModel.t('alert.confirm.deleteLoc'),
        'question', true);

    if (result.isConfirmed) {
        await locationsModel.deleteLocation(id);
        locationsController.refreshLocations()
    }
}

function repeatCheckboxOnChange(event) {
    const vid = document.querySelector('#file-preview > *'); // TODO selectors should be in the view
    vid.loop = event.target.checked;
}

function controlsCheckboxOnChange(event) {
    const vid = document.querySelector('#file-preview > *');
    vid.controls = event.target.checked;
}
