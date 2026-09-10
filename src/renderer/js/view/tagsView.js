export const tagsView = {

    init() {
        this.tagsContainer = document.getElementById('tags-container');
        this.fileTagsContainer = document.getElementById('file-tags-container');
    },

    getTagsContainer() { return this.tagsContainer; },

    getFileTagsContainer() { return this.fileTagsContainer; },

    getTagItemId(tag) {
        return tag.dataset.id;
    },

    getClosestTagItem(target) {
        return target.closest('.tag-label');
    },

    getClosestParentLi(target) {
        return target.closest('.parent-li');
    },

    expandTagItem(tag) {
        return tag.classList.toggle('expanded');
    },

    applyExpandedTags(expandedTags, selectorClass) {     
        expandedTags.forEach(tagId => {
            const tagElements = document.querySelectorAll(`.${selectorClass}[data-id="${tagId}"]`);
            tagElements.forEach(tagElement => {
                if (tagElement.nodeName == "SPAN") {
                    tagElement.classList.add('expanded');            
                    const siblingUl = tagElement.nextElementSibling;
                    if (siblingUl && siblingUl.nodeName === "UL") {                
                        siblingUl.style.display = "block";
                        tagElement.parentElement.classList.add("expanded");
                    }

                }
            });       
        });
    },

    isTagItem(target) {
        return target.closest('.tag-item');
    },

    isFileTagItem(target) {
        return target.closest('.file-tag-item');
    },

    renderTagHierarchyString(hierarchy) { 
        const hierarchyTagNames = hierarchy.map(t => t.name);
        return hierarchyTagNames.join(' > ');
    },

    renderTagHierarchyDiv(hierarchy) { 
        const div = document.createElement('div');
        hierarchy.forEach((tag, index) => {
            const tagSpan = document.createElement('span');
            tagSpan.className = 'tag-label';
            tagSpan.style.backgroundColor = tag.color;
            tagSpan.style.color = tag.textColor;
            tagSpan.textContent = tag.name;
            div.appendChild(tagSpan);

            if (index < hierarchy.length - 1) {
                const separator = document.createElement('span');
                separator.textContent = '>';
                separator.className = 'tag-separator';
                div.appendChild(separator);
            }
        });

        return div;
    },

    renderTagTree({
        container,
        tagHierarchy,
        tagClass = '',
        childrenInitiallyVisible = false,
        onTagClick = null
    }) {

        if (typeof container === 'string') {
            container = document.getElementById(container);
        }
        if (!container) return;


        function createTagList(tags) {
            const ul = document.createElement("ul");
            tags.forEach(tag => {
                const li = document.createElement("li");
                const span = document.createElement("span");
                
                span.dataset.id = tag.id;
                span.textContent = tag.name;
                span.className = 'tag-label';
                if (tagClass) span.classList.add(tagClass);           
                span.style.color = tag.textColor;
                span.style.backgroundColor = tag.color;

                li.appendChild(span);

                span.addEventListener("click", () => {
                    if (onTagClick) {
                        onTagClick(tag);
                    } else if (li.querySelector("ul")) {
                        // Default expand/collapse behavior
                        const childUl = li.querySelector("ul");
                        if (childUl) {
                            const isVisible = childUl.style.display !== "none";
                            childUl.style.display = isVisible ? "none" : "block";
                            li.classList.toggle("expanded", !isVisible);
                        }
                    }
                });

                if (container.id === 'tags-container') { 
                    span.draggable = true;

                    span.addEventListener("dragstart", (e) => {
                        e.dataTransfer.setData("text/plain", tag.id);
                        span.classList.add('tag-dragging');
                        container.classList.add('tag-drag-over');
                        container.querySelectorAll('.parent-li.expanded')
                            .forEach(element => element.classList.add('tag-drag-over'));
                    });

                    span.addEventListener("dragend", (e) => {
                        span.classList.remove('tag-dragging', "tag-drag-over-span");
                        container.classList.remove('tag-drag-over');
                        container.querySelectorAll('.parent-li')
                            .forEach(element => element.classList.remove('tag-drag-over'));
                    });
                }

                if (tag.children && tag.children.length > 0) {
                    const childrenUl = createTagList(tag.children);
                    childrenUl.style.display = childrenInitiallyVisible ? "block" : "none";
                    li.classList.add("parent-li");
                    li.dataset.id = tag.id;
                    if (childrenInitiallyVisible) li.classList.add("expanded");
                    li.appendChild(childrenUl);
                }

                ul.appendChild(li);
            });
            return ul;
        }

        container.innerHTML = "";
        const tree = createTagList(tagHierarchy);
        container.appendChild(tree);
    },

    onAddTagClick(handler) {
        const el = document.getElementById('add-tag');
        el.addEventListener('click', () => handler());
    },

    onTagsContainerClick(handler) {
        this.tagsContainer.addEventListener('click', (e) => handler(e));
    },

    onFileTagsContainerClick(handler) {
        this.fileTagsContainer.addEventListener('click', (e) => handler(e));
    },

    onTagContainerDrop(handler) {

        this.tagsContainer.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.getClosestTagItem(e.target)?.classList.add('tag-drag-over-span');
        });

        this.tagsContainer.addEventListener('dragleave', (e) => {
            e.preventDefault();
            this.getClosestTagItem(e.target)?.classList.remove('tag-drag-over-span');
        });

        this.tagsContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            this.getClosestTagItem(e.target)?.classList.remove('tag-drag-over-span');
            handler(e);
        });
    },
}

export const TagClass = Object.freeze({
    FILE_TAG_ITEM: 'file-tag-item',
    TAG_ITEM: 'tag-item'
});