const ExpoKeepAwakeTag = 'ExpoKeepAwakeDefaultTag';

function useKeepAwake() {}

async function isAvailableAsync() {
  return false;
}

async function activateKeepAwakeAsync() {}

async function activateKeepAwake() {}

async function deactivateKeepAwake() {}

function addListener() {
  return { remove() {} };
}

module.exports = {
  ExpoKeepAwakeTag,
  useKeepAwake,
  isAvailableAsync,
  activateKeepAwakeAsync,
  activateKeepAwake,
  deactivateKeepAwake,
  addListener,
};
