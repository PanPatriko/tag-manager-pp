import { filesModel } from '../model/filesModel.js';
import { i18nModel } from '../model/i18nModel.js';
import { paginationModel } from '../model/paginationModel.js';
import { settingsModel } from '../model/settingsModel.js';

import { i18nView } from '../view/i18nView.js';
import { settingsView } from '../view/settingsView.js';

import { infoPageController } from './infoPageController.js';
import { filesController } from './filesController.js';
import { paginationController } from './paginationController.js';
import { previewPageController } from './previewPageController.js';

export const settingsController = {
    
    async init() {
        settingsView.init();

        document.body.className = settingsModel.theme;

        settingsView.setLanguage(settingsModel.language);
        await setLanguage(settingsModel.language);

        const iconSize = settingsModel.iconSize;
        settingsView.setIconSize(iconSize);
        settingsView.applyIconSize(iconSize);

        const maxFiles = settingsModel.maxFilesPerPage;
        settingsView.setMaxFiles(maxFiles);

        settingsView.setThumGen(settingsModel.thumbGen);

        settingsView.setSearchBarMode(settingsModel.searchBarMode);
        settingsView.setTagModalMode(settingsModel.tagModalMode);
        settingsView.setFileTagModalMode(settingsModel.fileTagModalMode);

        settingsView.setVidAutoplay(settingsModel.vidAutoplay);
        settingsView.setVidLoop(settingsModel.vidLoop);

        settingsView.setDefaultTagColor(settingsModel.defTagBgColor);
        settingsView.setDefaultTagTextColor(settingsModel.defTagTextColor);

        settingsView.onOpenModalClick(() => {
            settingsView.openModal();
        });

        settingsView.onCloseModalClick(() => {
            settingsView.closeModal();
        });

        settingsView.onToggleThemeClick(() => {
            const newTheme = settingsModel.theme === 'light-theme' ? 'dark-theme' : 'light-theme';
            settingsModel.theme = newTheme;
            document.body.className = newTheme;
            previewPageController.sendPostMessage('update-theme', { theme: newTheme });
        });

        settingsView.onInfoButtonClick(() => {
            infoPageController.openTab();
        });

        settingsView.onLanguageChange(async (lang) => {
            settingsModel.language = lang;
            await setLanguage(lang);
            previewPageController.sendPostMessage('update-lang', { language: lang });
            infoPageController.sendPostMessage('update-lang', { language: lang });
        });

        settingsView.onIconSizeChange((size) => {
            settingsModel.iconSize = size;
            settingsView.applyIconSize(size);
        });

        settingsView.onMaxFilesChange(async (value) => {
            settingsModel.maxFilesPerPage = value;
            paginationModel.setCurrentPage(1);
            if (filesModel.files.length > 0) {
                await filesController.displayFiles();
            }
        });

        settingsView.onThumbGenChange((checked) => {
            settingsModel.thumbGen = checked;
        });

        settingsView.onThumbsClearClick(async () => {
            const { success, message } = await window.api.clearThumbnailCache();
            if (success) {
                showPopup(i18nModel.t('settings.files.thumbnailClearSuccess'), 'success');
            } else {
                showPopup(message, 'error');
            }
        });

        settingsView.onSearchBarModeChange((value) => {
            settingsModel.searchBarMode = value;
        });

        settingsView.onTagModalModeChange((value) => {
            settingsModel.tagModalMode = value;
        });

        settingsView.onFileTagModalModeChange((value) => {
            settingsModel.fileTagModalMode = value;
        });

        settingsView.onVidAutoplayChange((checked) => {
            settingsModel.vidAutoplay = checked;
        });

        settingsView.onVidLoopChange((checked) => {
            settingsModel.vidLoop = checked;
        });

        settingsView.onDefaultTagColorChange((value) => {
            settingsModel.defTagBgColor = value;
        });

        settingsView.onDefaultTagTextColorChange((value) => {
            settingsModel.defTagTextColor = value;
        });   
    }
}

async function setLanguage(locale) {
    await i18nModel.load(locale);
    i18nView.applyTranslations(i18nModel.translations);
    paginationController.updatePagination();
}
