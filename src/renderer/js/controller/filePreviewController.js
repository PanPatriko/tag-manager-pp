import { filesModel } from '../model/filesModel.js';
import { fileTagsModel } from '../model/fileTagsModel.js';
import { i18nModel } from '../model/i18nModel.js';
import { settingsModel } from '../model/settingsModel.js';
import { tagsModel, TagType } from '../model/tagsModel.js';

import { filePreviewView } from '../view/filePreviewView.js';
import { rightSidebarView } from '../view/rightSidebarView.js';
import { tagsView, TagClass } from '../view/tagsView.js';

import { filesController } from './filesController.js';
import { previewPageController } from './previewPageController.js';

let currentDetach = null;
let isResizing = false;
let fileExists = null;

export const  filePreviewController = {

    initpreviewPage() {
        filePreviewView.initpreviewPage();
    },

    init() {
        filePreviewView.init();

        filePreviewView.onFileNameSaveClick(() => {
            handleFileNameSave();
        });

        filePreviewView.onFileDescSaveClick(() => {
            handleFileDescSave();
        });

        filePreviewView.onFileNameInput(() => {
            if (!fileExists) return;
            if (filePreviewView.getFileNameValue().trim() 
                === filesModel.currentPreviewFile?.name) {
                filePreviewView.hideFileNameSaveButton();
                return;
            }
            filePreviewView.showFileNameSaveButton();
        });
    },

    async renderFileInfo(file) {
        // reset tag area
        filePreviewView.clearTags();

        // no file -> clear fields and preview
        if (!file) {
            filePreviewView.clearFileInfo();
            filePreviewView.clearPreview();
            return;
        }

        filePreviewView.setFileInfo(file);

        try {
            const tags = await fileTagsModel.getFileTags(file.id);
            if (!tags || tags.length === 0) {
                return;
            }

            const completeTags = tagsModel.addMissingParentTags(tags);
            const tagHierarchy = tagsModel.buildTagHierarchy(completeTags);

            tagsView.renderTagTree({
                container: tagsView.getFileTagsContainer(),
                tagHierarchy,
                tagClass: TagClass.FILE_TAG_ITEM,
                childrenInitiallyVisible: false
            });

            tagsView.applyExpandedTags(tagsModel.getExpandedTags(TagType.EXPANDED_FILE_TAGS), TagClass.FILE_TAG_ITEM);

        } catch (err) {
            console.error('renderFileInfo: failed to load tags', err);
        }
    },

    async renderFilePreview(file) {
        // detach previous listeners
        if (typeof currentDetach === 'function') {
            currentDetach();
            currentDetach = null;
        }

        filePreviewView.clearPreview();

        if (!file || !file.path) {
            // nothing to render
            fileExists = false;
            return;
        }

        if (!await window.api.fileExists(file.path)) {
            filePreviewView.setError('fileInfo.deleted', i18nModel.t('fileInfo.deleted'));
            fileExists = false;
            return;
        }

        fileExists = true;

        const imgRegex = /\.(jpg|jpeg|png|gif|webp)$/i;
        const vidRegex = /\.(mp4|webm|ogg)$/i;

        try {
            let el = null;
            if (imgRegex.test(file.path)) {
                el = filePreviewView.renderImage(file);
            } else if (vidRegex.test(file.path)) {

                // Determine whether we're in the preview window (no right sidebar)
                // or the main window.
                const pathname = (window.location && window.location.pathname) ? window.location.pathname.toLowerCase() : '';
                const isPreviewWindow = pathname.endsWith('preview.html');

                let isHidden = false;
                if (isPreviewWindow) {
                    isHidden = false;
                } else {
                    isHidden = rightSidebarView.isSidebarHidden();
                }

                const settings = {
                    autoplay: isHidden ? false : settingsModel.vidAutoplay,
                    loop: settingsModel.vidLoop,
                };
                el = filePreviewView.renderVideo(file, settings);

            } else {
                filePreviewView.setError('fileInfo.formatErr', i18nModel.t('fileInfo.formatErr'));
                return;
            }

            // attach interactions and keep a detach function
            currentDetach = attachInteractions(el);
        } catch (err) {
            console.error('renderFilePreview error', err);
            filePreviewView.setError('fileInfo.formatErr', i18nModel.t('fileInfo.formatErr'));
        }
    },

    releasePreviewResources() {
        if (typeof currentDetach === 'function') {
            currentDetach();
            currentDetach = null;
        }

        filePreviewView.clearPreview();
    }
};

function attachInteractions(element) {
    let scale = 1;
    let isDragging = false;
    let startX = 0, startY = 0;
    let initialX = 0, initialY = 0;

    // For consistent removal we declare handlers as named functions
    const onWheel = (e) => {
        e.preventDefault();
        scale += (e.deltaY < 0) ? 0.1 : -0.1;
        if (scale < 0.1) scale = 0.1;
        filePreviewView.setTransform(element, scale);
    };

    const onDblClick = () => {
        scale = 1;
        filePreviewView.setTransform(element, scale);
        filePreviewView.resetPosition(element);
    };

    const onMouseDown = (e) => {
        // only left button
        if (e.button !== 0) return;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        // offsetLeft/Top are relative to offsetParent (preview)
        initialX = element.offsetLeft;
        initialY = element.offsetTop;
        element.style.cursor = 'grabbing';
        e.preventDefault();
    };

    const onMouseMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        filePreviewView.setPosition(element, initialX + dx, initialY + dy);
    };

    const onMouseUp = () => {
        if (!isDragging) return;
        isDragging = false;
        element.style.cursor = 'grab';
    };

    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('dblclick', onDblClick);
    element.addEventListener('mousedown', onMouseDown);

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    // Return a detach function to remove handlers when preview changes
    return function detach() {
        element.removeEventListener('wheel', onWheel);
        element.removeEventListener('dblclick', onDblClick);
        element.removeEventListener('mousedown', onMouseDown);

        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
    };
}

async function handleFileNameSave() {
    const current = filesModel.currentPreviewFile;
    if (!current) return;

    const newFileName = filePreviewView.getFileNameValue().trim();
    const fileId = current.id;
    const oldFilePath = current.path;
    const fileEntry = filesModel.getFileByPath(oldFilePath);

    try {
        filePreviewController.releasePreviewResources();
        previewPageController.releasePreview();

        // Give Chromium a moment to tear down video decoding/file handles
        // before the main process attempts the filesystem rename.
        await new Promise(resolve => setTimeout(resolve, 50));

        // choose API once
        const result = await window.api.updateFileName(fileId, newFileName, oldFilePath)

        if (!result || !result.success) {
            const errMsg = result?.error ?? 'Unknown';
            await filePreviewController.renderFilePreview(current);
            previewPageController.sendPostMessage('update-preview', { file: current });
            if (result?.fileExists) {
                showPopup(i18nModel.t('alert.changeFileNameExists'), 'error');
            } else {
                showPopup(i18nModel.t('alert.changeFileNameErr') + errMsg, 'error');
            }
            return;
        }

        // apply success changes
        const newPath = result.newFilePath ?? oldFilePath;
        current.name = newFileName;
        current.path = newPath;
        filePreviewView.setFilePathValue(newPath);
        filePreviewView.hideFileNameSaveButton();

        // update in-memory filesModel entry if present
        if (fileEntry) {
            fileEntry.name = newFileName;
            fileEntry.path = newPath;
        }

        await filePreviewController.renderFileInfo(current);
        await filePreviewController.renderFilePreview(current);
        previewPageController.sendPostMessage('update-preview', { file: current });

        // refresh preview info and file list UI
        filesController.displayFiles();
    } catch (err) {
        await filePreviewController.renderFilePreview(current);
        previewPageController.sendPostMessage('update-preview', { file: current });
        showPopup(i18nModel.t('alert.changeFileNameErr') + err, 'error');
    }
}

async function handleFileDescSave() {
    const current = filesModel.currentPreviewFile;
    if (!current) return;

    const fileId = current.id;
    const fileEntry = filesModel.getFileByPath(current.path);
    const newFileDesc = filePreviewView.getFileDescValue();

    fileEntry.description = newFileDesc;

    if (fileId) {
        try {
            await window.api.updateFileDesc(fileId, newFileDesc);
        } catch (err) {
            showPopup(i18nModel.t('alert.changeFileDescErr') + err, 'error');
        }
    }
    
    showPopup(i18nModel.t('alert.changeFileDescSuccess'), 'success');
}

