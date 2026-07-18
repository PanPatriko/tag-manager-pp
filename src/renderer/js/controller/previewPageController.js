import { i18nModel } from '../model/i18nModel.js';
import { settingsModel } from '../model/settingsModel.js';

import { previewPageView } from '../view/previewPageView.js';

import { contextMenuController } from './contextMenuController.js';
import { filePreviewController } from './filePreviewController.js';

export const previewPageController = {
    file: null,
    previewWindow: null,

    async init() {

        previewPageView.init();
        filePreviewController.initpreviewPage();
        contextMenuController.initpreviewPage();

        previewPageView.setTheme(settingsModel.theme);

        await i18nModel.load(settingsModel.language);
        previewPageView.setPageTitle(i18nModel.t('previewPage.title') || 'File Preview');

        this.setupEventListeners();
        
        const file = this.getFileFromStorage();
        if (file) {
            await filePreviewController.renderFilePreview(file);
            this.file = file;
        }
    },

    setupEventListeners() {

        // Arrow key navigation
        document.addEventListener('keydown', (event) => {
            if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && window.opener) {
                window.opener.postMessage({
                    type: 'preview-arrow',
                    key: event.key
                }, '*');
            }
        });

        // Listen for updates from main window
        window.addEventListener('message', (event) => this.handleWindowMessage(event));
    },

    async handleWindowMessage(event) {
        const { type, file, language, theme } = event.data || {};

        if (type === 'update-preview' && file) {
            this.file = file;
            await filePreviewController.renderFilePreview(file);
        }

        if (type === 'release-preview') {
            filePreviewController.releasePreviewResources();
        }

        if (type === 'update-lang' && language) {
            await i18nModel.load(language);
            previewPageView.setPageTitle(i18nModel.t('previewPage.title') || 'File Preview');
        }

        if (type === 'update-theme' && theme) {
            previewPageView.setTheme(theme);
        }
    },

    getFileFromStorage() {
        const stored = sessionStorage.getItem('previewFile');
        if (stored) {
            return JSON.parse(stored);
        }
    },

    openTab() {
        if (this.previewWindow && !this.previewWindow.closed) {
            this.previewWindow.close();
        }
        this.previewWindow = window.open('preview.html', 'filepreviewPage');
    },

    sendPostMessage(type, data) {
        if (this.previewWindow && !this.previewWindow.closed) {
            this.previewWindow.postMessage({ type, ...data }, '*');
        }
    },

    releasePreview() {
        this.sendPostMessage('release-preview', {});
    }
};
