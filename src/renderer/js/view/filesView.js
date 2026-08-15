export const filesView = {

    init() {
        this.sortBy = document.getElementById('sort-by-select');
        this.sortOrder = document.getElementById('sort-order-select');
        this.loadingBar = document.getElementById('sort-loading-bar');
        this.panel = document.getElementById('files-panel');
    },

    addIdToContainer(file) {
        const container = this.findFileContainerByPath(file.path);
        if (!container) return;
        container.dataset.id = file.id;
    },

    removeIdFromContainer(id) {
        const container = this.findFileContainerById(id);
        if (!container) return;
        container.dataset.id = null;
    },

    selectAllFiles() {
        document.querySelectorAll('.file-container').forEach(el => {
            el.setAttribute('data-checked', 'true');
        });
    },

    resetSelection() {
        document.querySelectorAll('.file-container').forEach(file => {
            file.dataset.checked = 'false';
        });
    },

    findAllContainers() {
        return Array.from(document.querySelectorAll('.file-container'));
    },

    findFileContainer(file) {
        if (file.id) {
            const containerById = this.findFileContainerById(file.id);
            if (containerById) {
                return containerById;
            }
        }
        return this.findFileContainerByPath(file.path);
    },

    findFileContainerById(id) {
        return document.querySelector(`.file-container[data-id="${id}"]`);
    },

    findFileContainerByPath(path) {
        return document.querySelector(`.file-container[data-path="${CSS.escape(path)}"]`);
    },

    setContainerSelected(container, isSelected) {
        if (!container) return;
        container.dataset.checked = isSelected ? 'true' : 'false';
    },

    showLoadingBar() {
        this.loadingBar.value = 0;
        this.loadingBar.classList.remove('hidden');
    },

    hideLoadingBar() {
        this.loadingBar.classList.add('hidden');
    },

    updateLoadingBar(progress) {
        this.loadingBar.value = progress;
    },

    clearPanel() {
        this.panel.innerHTML = '';
    },

    createFileElement(file, options = {}) {
        const { thumbnailSrc = '', containerSize } = options;

        const containerWrapper = document.createElement('div');
        containerWrapper.className = 'file-container-wrapper';

        const span = document.createElement('span');
        span.className = 'file-container-text';
        span.textContent = file.name;

        const container = document.createElement('div');
        container.style.width = containerSize + 'px';
        container.style.height = containerSize + 'px';
        container.setAttribute('title', file.name);
        container.className = 'file-container';
        container.dataset.path = file.path;
        container.dataset.id = file.id;

        const thumbnail = document.createElement('img');
        thumbnail.className = 'file-thumbnail';
        thumbnail.alt = file.name;
        thumbnail.src = thumbnailSrc;
        thumbnail.style.width = '75%';
        thumbnail.style.height = '75%';   

        container.appendChild(thumbnail);
        containerWrapper.appendChild(container);
        containerWrapper.appendChild(span);

        this.panel.appendChild(containerWrapper);
    },

    updateFileElementThumbnail(file, options = {}) {
        const { thumbnailSrc = '', fullSize = false, missing = false } = options;
        
        const container = this.findFileContainer(file);
        if (!container) return;

        const thumbnail = container.querySelector('.file-thumbnail');

        thumbnail.src = thumbnailSrc;
        thumbnail.style.width = '100%';
        thumbnail.style.height = '100%';

        if (fullSize) {
            thumbnail.style.width = '100%';
            thumbnail.style.height = '100%';
        } else {
            thumbnail.style.width = '75%';
            thumbnail.style.height = '75%';
        }

        if (missing) {
            container.style.backgroundColor = 'pink';
        }
    },


    getClosestFileContainer(target) {
        return target.closest('.file-container');
    },

    onSortByChange(handler) {
        this.sortBy.addEventListener('change', (e) => handler(e.target.value));
    },

    onSortOrderChange(handler) {
        this.sortOrder.addEventListener('change', (e) => handler(e.target.value));
    },
    
    onPanelClick(handler) {
        this.panel.addEventListener('click', (e) => handler(e));
    },

    onPanelDblClick(handler) {
        this.panel.addEventListener('dblclick', (e) => handler(e));
    },
}