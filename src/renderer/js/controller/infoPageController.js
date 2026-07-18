import { i18nModel } from '../model/i18nModel.js';
import { settingsModel } from '../model/settingsModel.js';

import { infoPageView } from '../view/infoPageView.js';

import { i18nView } from '../view/i18nView.js';

export const infoPageController = {
    previewWindow: null,

    async init() {

        infoPageView.init();

        await i18nModel.load(settingsModel.language);
        infoPageView.setPageTitle(i18nModel.t('infoPage.title') || 'File Preview');
        i18nView.applyTranslations(i18nModel.translations);

        const version = window.api?.getAppVersion ? await window.api.getAppVersion() : i18nModel.t('infoPage.version.unknown');
        const versionLabel = `${i18nModel.t('infoPage.version')} ${version}`;
        infoPageView.setAppVersion(versionLabel);

        this.setupEventListeners();
    },

    setupEventListeners() {
        // Listen for updates from main window
        window.addEventListener('message', (event) => this.handleWindowMessage(event));
        infoPageView.onGithubClick(() => {
            window.api.openExt('https://github.com/PanPatriko/tag-manager-pp');
        });
    },

    async handleWindowMessage(event) {
        const { type, language }  = event.data || {};

        if (type === 'update-lang' && language) {
            await i18nModel.load(language);
            infoPageView.setPageTitle(i18nModel.t('infoPage.title') || 'File Preview');
            i18nView.applyTranslations(i18nModel.translations);
        }
    },

    openTab() {
        if (this.previewWindow && !this.previewWindow.closed) {
            this.previewWindow.close();
        }    
        this.previewWindow = window.open('info.html', 'infoPage', 'width=800,height=600');
    },

    sendPostMessage(type, data) {
        if (this.previewWindow && !this.previewWindow.closed) {
            this.previewWindow.postMessage({ type, ...data }, '*');
        }
    },
};
