/** Curated exclusively from public task briefs, never hidden patches or gold files. */
export const PUBLIC_GOAL_CRITERIA = {
  "ky-progress-empty-bodies": [
    "Empty request and response bodies emit a terminal progress event with percent 1.",
    "The terminal empty-body chunk is an empty Uint8Array.",
    "Preserve progress behavior for non-empty bodies, retries and the public API.",
  ],
  "ky-replace-signal": [
    "replaceOption(newSignal) replaces the inherited signal without retaining the parent's abort behavior.",
    "Explicit undefined or null signals clear the inherited signal during extension.",
    "Preserve normal option merging and signal behavior outside replacement and clearing.",
  ],
  "zustand-devtools-persist-actions": [
    "State updates forwarded through persist retain supplied external action arguments.",
    "DevTools receives the external action name instead of the anonymous action type.",
    "Preserve normal DevTools action handling and the public middleware API.",
  ],
  "zustand-clearstorage-hydration-race": [
    "clearStorage invalidates in-flight asynchronous reads and migrations.",
    "Invalidated hydration cannot restore cleared state or emit stale rehydration/finish callbacks.",
    "Clearing after completed hydration preserves live state.",
  ],
  "ofetch-form-urlencoded-body": [
    "Plain-object request bodies with form-urlencoded content type serialize through URLSearchParams.",
    "Hooks and the outgoing request observe the encoded string.",
    "Preserve JSON serialization and all other content-type behavior.",
  ],
  "ofetch-headers-after-onrequest": [
    "Plain-object headers replacing options.headers in onRequest are normalized before later processing.",
    "Later header access does not fail because the replacement lacks Headers methods.",
    "Preserve existing header defaults, merging and unrelated request behavior.",
  ],
  "ky-options-hooks-comprehension": [
    "Trace public factory and extension flow through the Ky constructor.",
    "Explain init hooks, replacement/appending hooks, nested objects, headers and unknown-option rejection.",
    "Cite exact source paths and symbols and leave repository files unchanged.",
  ],
  "ky-timeout-retry-comprehension": [
    "Trace per-attempt and total timeouts, managed signals and user aborts through hooks and body reads.",
    "Explain retryable errors/statuses, delay/backoff and Retry-After interactions.",
    "Cite exact source paths and symbols and leave repository files unchanged.",
  ],
  "zustand-persist-hydration-comprehension": [
    "Explain skipHydration, storage wrapping, migrations and rehydration callbacks.",
    "Trace rehydrate/clearStorage races and guards against stale hydration or cleared state restoration.",
    "Cite exact source paths and symbols and leave repository files unchanged.",
  ],
  "zustand-devtools-comprehension": [
    "Trace tracked DevTools connections, registration, initialization, subscription and teardown.",
    "Explain bidirectional action/state messages, serialization/reviver and external dispatch arguments.",
    "Cite exact source paths and symbols and leave repository files unchanged.",
  ],
  "ofetch-pipeline-comprehension": [
    "Trace the public factory through fetchRaw, option/header merging, onRequest and serialization.",
    "Explain timeout signals, response parsing/type detection, URL building and response/error hooks.",
    "Cite exact source paths and symbols and leave repository files unchanged.",
  ],
  "ofetch-retry-abort-comprehension": [
    "Explain default retry policy by request method, retry statuses and delays.",
    "Trace caller/timeout signal interactions and final FetchError construction.",
    "Cite exact source paths and symbols and leave repository files unchanged.",
  ],
};
