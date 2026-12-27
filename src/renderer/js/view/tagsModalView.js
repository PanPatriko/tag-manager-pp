import { tagsView } from "./tagsView.js";

export const tagsModalView = {

    init() {
        this.modal = document.getElementById('tag-form-modal');
        this.title = document.getElementById('tag-modal-title');

        this.tagName = document.getElementById('tag-name');
        this.tagColor = document.getElementById('color');
        this.tagTextColor = document.getElementById('textcolor');

        this.parentTag = document.getElementById('parent-tag');
        this.parentTagName = document.getElementById('parent-name');
        this.parentTagSuggestions = document.getElementById('parent-suggestions');

        this.relatedTags = document.getElementById('related-tags');
        this.relatedTagName = document.getElementById('related-tag-name');
        this.relatedTagsSuggestions = document.getElementById('related-tag-suggestions');
    },

    getTagNameValue() { return this.tagName.value; },

    getTagColorValue() { return this.tagColor.value; },

    getTagTextColorValue() { return this.tagTextColor.value; },

    getParentTagNameValue() { return this.parentTagName.value; },

    getRelatedTagNameValue() { return this.relatedTagName.value; },

    closeModal() {
        this.parentTag.innerHTML = '';      
        this.parentTagName.value = '';
        this.relatedTags.innerHTML = '';
        this.relatedTagName.value = '';
        this.modal.classList.add('hidden');
    },

    openModal(tagModalState) {
        this.title.innerText = tagModalState.title;
        this.tagName.value = tagModalState.tagName;
        this.tagColor.value = tagModalState.tagColor;
        this.tagTextColor.value = tagModalState.tagTextColor;

        if(tagModalState.tagHierarchy) {
            const div = tagsView.renderTagHierarchyDiv(tagModalState.tagHierarchy);
            this.parentTag.appendChild(div);
        } else {
            this.parentTag.innerHTML = '';
        }

        tagModalState.relatedTags.forEach(tag => this.addRelatedTag(tag));

        this.modal.classList.remove('hidden');
        this.tagName.focus();
    },

    clearParentTag() {
        this.parentTag.innerHTML = '';
        this.parentTagName.value = '';    
    },

    clearParentSuggestions() {
        this.parentTagSuggestions.innerHTML = '';
    },

    hideParentSuggestions() {
        this.parentTagSuggestions.classList.add('hidden');
    },

    showParentSuggestions() {
        this.parentTagSuggestions.classList.remove('hidden');
    },

    renderParentSuggestion(tagHierarchy) {
        const li = document.createElement('li');
        const div = tagsView.renderTagHierarchyDiv(tagHierarchy);
        li.appendChild(div);
        this.parentTagSuggestions.appendChild(li);
        return li;
    },

    setSelectedParentTag(tagHierarchy) {
        const div = tagsView.renderTagHierarchyDiv(tagHierarchy);
        this.parentTag.appendChild(div);
    },

    getClosestParentTagLabel(target) {
        return target.closest('.tag-label');
    },

    clearRelatedTagsSuggestions() {
        this.relatedTagsSuggestions.innerHTML = '';
    },

    clearRelatedTagName() {
        this.relatedTagName.value = '';
    },

    hideRelatedTagsSuggestions() {
        this.relatedTagsSuggestions.classList.add('hidden');
    },

    showRelatedTagsSuggestions() {
        this.relatedTagsSuggestions.classList.remove('hidden');
    },

    renderRelatedTagsSuggestion(tagHierarchy) {
        const li = document.createElement('li');
        const div = tagsView.renderTagHierarchyDiv(tagHierarchy);
        li.appendChild(div);
        this.relatedTagsSuggestions.appendChild(li);
        return li;
    },

    addRelatedTag(tag) {
        const tagDiv = document.createElement('div');

        tagDiv.dataset.id = tag.id
        tagDiv.className = 'tag';
        tagDiv.textContent = tag.name;
        tagDiv.title = tagsView.renderTagHierarchyString(tag.hierarchy);

        tagDiv.style.color = tag.textColor;
        tagDiv.style.backgroundColor = tag.color;

        this.relatedTags.appendChild(tagDiv);
    },

    removeRelatedTag(tag) {
        this.relatedTags.removeChild(tag);
    },

    isRelatedTagClicked(target) {
        return target.className === 'tag';
    },

    onCancelClick(handler) {
        const el = document.getElementById('tag-modal-cancel');
        el.addEventListener('click', () => handler());
        this.modal.querySelector('.modal-close').addEventListener('click', () => handler());
    },

    onOkClick(handler) {
        const el = document.getElementById('tag-modal-ok');
        el.addEventListener('click', () => handler());
    },

    onParentTagClick(handler) {
        const el = document.getElementById('parent-tag');
        el.addEventListener('click', (e) => handler(e));
    },

    onParentTagNameBlur(handler) {
        this.parentTagName.addEventListener('blur', () => handler());
    },

    onParentTagNameFocus(handler) {
        this.parentTagName.addEventListener('focus', () => handler());
    },

    onParentTagNameInput(handler) {
        this.parentTagName.addEventListener('input', () => handler());
    },

    onRelatedTagNameBlur(handler) {
        this.relatedTagName.addEventListener('blur', () => handler());
    },

    onRelatedTagNameFocus(handler) {
        this.relatedTagName.addEventListener('focus', () => handler());
    },

    onRelatedTagNameInput(handler) {
        this.relatedTagName.addEventListener('input', () => handler());
    },

    onRelatedTagsContainerClick(handler) {
        this.relatedTags.addEventListener('click', (event) => handler(event));
    }
}