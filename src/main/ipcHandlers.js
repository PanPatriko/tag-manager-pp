const { ipcMain, shell, dialog, app } = require('electron');
const path = require('path');
const fs = require('fs');

const { getDirectoryHierarchy, getDirectoryParent, locateMissingFiles, getFilesInPath, enrichFileWithMetadata } = require('./utils/files.js');
const { getOrCreateThumbnail, clearThumbnailCache } = require('./utils/thumbnail.js');
const { getTags, getTagById, createTag, updateTag, deleteTag } = require('./db/tags.js');
const { getFiles, getFileById, getFileByPath, getAllFilesInDirectory, searchFiles, addFile, updateFileName, updateFileDesc, deleteFile } = require('./db/files.js');
const { getFileTags, addFileTag, deleteFileTag } = require('./db/filetags.js');
const { getLocations, createLocation, updateLocation, deleteLocation } = require('./db/locations.js');
const { getRelatedTags, createRelation, deleteRelation } = require('./db/tag_relations.js');

// ipcMain.handle for tags.js
ipcMain.handle('dbtags:get-tags', async (event,) => {
  return await getTags();
});

ipcMain.handle('dbtags:get-tag-by-id', async (event, id) => {
  return await getTagById(id);
});

ipcMain.handle('dbtags:create-tag', async (event, tagData) => {
  return await createTag(tagData);
});

ipcMain.handle('dbtags:update-tag', async (event, tagData) => {
  return await updateTag(tagData);
});

ipcMain.handle('dbtags:delete-tag', async (event, id) => {
  return await deleteTag(id);
});

// ipcMain.handle for files.js
ipcMain.handle('dbfiles:get-files', async (event) => {
  return await getFiles();
});

ipcMain.handle('dbfiles:get-file-by-id', async (event, id) => {
  return await getFileById(id);
});

ipcMain.handle('dbfiles:get-file-by-path', async (event, path) => {
  return await getFileByPath(path);
});

ipcMain.handle('dbfiles:get-all-files-in-directory', async (event, directoryPath) => {
  return await getAllFilesInDirectory(directoryPath);
});

ipcMain.handle('dbfiles:add-file', async (event, fileData) => {
  return await addFile(fileData);
});

ipcMain.handle('dbfiles:search-files', async (event, andTags, orTags, notTags) => {
  return await searchFiles(andTags, orTags, notTags);
});

ipcMain.handle('dbfiles:delete-file', async (event, fileId) => {
  return await deleteFile(fileId);
});

ipcMain.handle('dbfiles:update-file-name', async (event, file, newFileName) => {
  const oldFilePath = file.path;
  const fileId = file.id;
  const newFilePath = path.join(path.dirname(oldFilePath), newFileName);

  try {
    if (oldFilePath !== newFilePath) {
      try {
        await fs.promises.access(newFilePath);
        return { success: false, fileExists: true };
      } catch (accessError) {
        if (accessError.code !== 'ENOENT') {
          throw accessError;
        }
      }
    }

    await fs.promises.rename(oldFilePath, newFilePath);

    if (fileId != null && file.isDuplicate === false) { // Only update the database if the file is not a duplicate
      await updateFileName({ name: newFileName, path: newFilePath, id: fileId });
    }
    return { success: true, newFilePath };
  } catch (error) {
    console.error('Error updating file name:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('dbfiles:update-file-desc', async (event, fileId, fileDesc) => {
  return await updateFileDesc({ id: fileId, desc: fileDesc });
});

// ipcMain.handle for filetags.js
ipcMain.handle('dbfiletags:get-file-tags', async (event, fileId) => {
  return await getFileTags(fileId);
});

ipcMain.handle('dbfiletags:add-file-tag', async (event, fileId, tagId) => {
  return await addFileTag(fileId, tagId);
});

ipcMain.handle('dbfiletags:delete-file-tag', async (event, fileId, tagId) => {
  return await deleteFileTag(fileId, tagId);
});

// ipcMain.handle for locations.js
ipcMain.handle('dblocations:get-locations', async (event,) => {
  return await getLocations();
});

ipcMain.handle('dblocations:add-location', async (event, locationData) => {
  return await createLocation(locationData);
});

ipcMain.handle('dblocations:update-location', async (event, locationData) => {
  return await updateLocation(locationData);
});

ipcMain.handle('dblocations:delete-location', async (event, locationId) => {
  return await deleteLocation(locationId);
});

// ipcMain.handle for tag_relations.js
ipcMain.handle('dbtagrelations:get-related-tags', async (event, tagId) => {
  return await getRelatedTags(tagId);
});

ipcMain.handle('dbtagrelations:create-relation', async (event, sourceTagId, targetTagId) => {
  return await createRelation(sourceTagId, targetTagId);
});

ipcMain.handle('dbtagrelations:delete-relation', async (event, sourceTagId, targetTagId) => {
  return await deleteRelation(sourceTagId, targetTagId);
});

// ipcMain.handle for path and shell operations
ipcMain.handle('path-join', (event, ...args) => {
  return path.join(...args);
});

ipcMain.handle('path-dirname', (event, p) => {
  return path.dirname(p);
});

ipcMain.handle('path-basename', (event, p, ext) => {
  return path.basename(p, ext);
});

ipcMain.handle('path-extname', (event, p) => {
  return path.extname(p);
});

ipcMain.handle('ext:open-ext', (event, path) => {
  return shell.openExternal(path);
});

ipcMain.handle('ext:open-file-explorer', async (event, filePath) => {
  const resolvedPath = path.resolve(filePath);
  try {
    shell.showItemInFolder(resolvedPath);
    return { success: true };
  } catch (error) {
    console.error(`Error opening file explorer: ${error.message}`);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('dialog:openFolder', async (event) => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });
  if (result.canceled) {
    return null;
  } else {
    return result.filePaths[0];
  }
});

ipcMain.handle('dialog:show-dialog', async (event, options) => {
  return await dialog.showMessageBox(options);
});

ipcMain.handle('app:get-version', () => {
  return app.getVersion();
});

ipcMain.handle('files:getFilesInPath', async (event, directoryPath) => {
  try {
    return await getFilesInPath(directoryPath);
  } catch (err) {
    console.error(`Error getting files in path ${directoryPath}:`, err);
    return { error: 'Unable to get files in path', message: err.message };
  }
});

ipcMain.handle('files:enrichFileWithMetadata', async (event, file, pathIndex) => {
  try {
    return await enrichFileWithMetadata(file, pathIndex);
  } catch (err) {
    console.error(`Error enriching file ${file.name}:`, err);
    return { error: 'Unable to enrich file', message: err.message };
  }
});

ipcMain.handle('files:locateMissingByFingerprint', async (event, missingFingerprints, scanPath) => {
  try {
    const results = await locateMissingFiles(event, missingFingerprints, scanPath);
    return results;
  } catch (err) {
    console.error(`Error locating missing files:`, err);
    return { success: false, message: err.message };
  }
});

ipcMain.handle('files:getDirectoryHierarchy', async (event, directoryPath) => {
  try {
    return getDirectoryHierarchy(directoryPath);
  } catch (error) {
    console.error(error);
    return null;
  }
});

ipcMain.handle('files:getDirectoryParent', async (event, directoryPath) => {
  try {
    return getDirectoryParent(directoryPath);
  } catch (error) {
    console.error(error);
    return null;
  }
});

ipcMain.handle('files:fileExists', async (event, filePath) => {
  try {
    await fs.promises.access(filePath);  // defaults to F_OK
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('files:getOrCreateThumbnail', async (event, file, generateIfMissing) => {
  try {
    return await getOrCreateThumbnail(file, generateIfMissing);
  } catch (error) {
    console.error(error);
    return null;
  }
});

ipcMain.handle('files:clearThumbnailCache', async (event) => {
  try {
    return await clearThumbnailCache();
  } catch (error) {
    console.error(error);
    return null;
  }
});
