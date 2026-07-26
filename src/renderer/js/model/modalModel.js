let modalMode = null;

let tagToEdit = null;
let selectedParentTag = null;

let locationToEdit = null;

let tagIds = [];
let relatedTagIds = [];
let deletedRelatedTagIds = [];

export const modalModel = { 

  get modalMode() { return modalMode; },
  set modalMode(mode) { modalMode = mode; },

  get tagToEdit() { return tagToEdit; },
  set tagToEdit(tag) { tagToEdit = tag; },

  get selectedParentTag() { return selectedParentTag; },
  set selectedParentTag(tag) { selectedParentTag = tag; },

  get locationToEdit() { return locationToEdit; },
  set locationToEdit(location) { locationToEdit = location; },

  get tagIds() { return tagIds; },
  set tagIds(ids) { tagIds = ids; },

  get relatedTagIds() { return relatedTagIds; },
  set relatedTagIds(ids) { relatedTagIds = ids; },

  get deletedRelatedTagIds() { return deletedRelatedTagIds; },
  set deletedRelatedTagIds(ids) { deletedRelatedTagIds = ids;},

  canAddTag(id) {
    return !tagIds.includes(id);
  },

  addTagId(tagId) {
    tagIds.push(tagId);
  },

  removeTagId(tagId) {
    tagIds = tagIds.filter(id => id !== tagId);
  },

  isTagIdsEmpty() {
    return tagIds.length === 0;
  },

  canAddRelatedTag(id) {
    return !relatedTagIds.includes(id);
  },

  addRelatedTagId(tagId) {
    deletedRelatedTagIds = deletedRelatedTagIds.filter(id => id !== tagId);
    relatedTagIds.push(tagId);
  },

  removeRelatedTagId(tagId) {
    relatedTagIds = relatedTagIds.filter(id => id !== tagId);
    deletedRelatedTagIds.push(tagId);
  },
}

export class TagModalState {
  constructor({ title, tagColor, tagTextColor, tagHierarchy = null, tagName = null, relatedTags = [] }) {
    this.title = title;
    this.tagColor = tagColor;
    this.tagTextColor = tagTextColor;
    this.tagHierarchy = tagHierarchy;
    this.tagName = tagName;
    this.relatedTags = relatedTags;
  }
}

export class LocationModalState {
  constructor({ title, name, path }) {
    this.title = title;
    this.name = name;
    this.path = path;
  }
}

export const ModalMode = Object.freeze({
    NEW: 'new',
    EDIT: 'edit'
});