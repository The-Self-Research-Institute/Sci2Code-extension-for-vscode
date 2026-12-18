export const ZOTERO_CONTEXT_PREFIX = "zotero:";


export const ZOTERO_CONTEXT = {
  INITIALIZED: "initialized", // default to loading state (notLoading = false when boolean is initialized)
  LOGGEDIN: "loggedIn",
  USERNAME: "username",
  USERID: "userId",
  ZOTERO_ITEMS: "zoteroItems",
  ZOTERO_COLLECTIONS: "zoteroCollections",
  AUTHENTICATING: "authenticating",
  LAST_SYNCED: "lastSynced",
  CACHED: "cached",
  LOAD_PROGRESS: "loadProgress",
  LIBRARY_VERSION: "libraryVersion",
  OFFLINE: "offline",
  CODE_ENABLED: "codeEnabled",
  CODE_LOCAL_ENGINE_ENABLED: "codeLocalEngineEnabled",
  WORKSPACE_FOUND: "workspaceFound",
  ERROR: "error",
  MODE: "mode",
  ADVANCED: "advanced",
  DELTA_FINDINGS_ENABLED: "deltaFindingsEnabled",
};

export const RESEARCH_FORM_COMMAND = "sci2code.submitResearchRequirement";
export const MY_SUBMISSIONS_COMMAND = "sci2code.mySubmissions";
