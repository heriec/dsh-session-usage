window.__ModuleLoader__.load({ id: "dsh-session-usage", factory(require) {
"use strict";
var sessionUsage = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/client/index.tsx
  var client_exports = {};
  __export(client_exports, {
    apply: () => apply,
    inject: () => inject
  });
  var React3 = __toESM(__require("react"), 1);

  // src/client/locale.ts
  var dict = {
    zh: {
      title: "\u4F1A\u8BDD\u7528\u91CF",
      main: "\u4E3B\u4EE3\u7406",
      sub: "\u5B50\u4EE3\u7406",
      model: "\u6A21\u578B",
      input: "\u8F93\u5165",
      output: "\u8F93\u51FA",
      total: "\u5408\u8BA1",
      share: "\u5360\u6BD4",
      none: "\u6682\u65E0\u7528\u91CF\u8BB0\u5F55",
      loading: "\u6B63\u5728\u8BFB\u53D6\u7528\u91CF\u2026",
      partial: "\u90E8\u5206\u7528\u91CF\u7F3A\u5931\uFF0C\u4EC5\u7EDF\u8BA1\u5DF2\u8BB0\u5F55\u7684\u6570\u636E",
      failed: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u4F1A\u8BDD\u7528\u91CF\uFF0C\u6B63\u5728\u91CD\u8BD5",
      stale: "\u6B63\u5728\u91CD\u8BD5\uFF0C\u5F53\u524D\u663E\u793A\u4E0A\u6B21\u8BFB\u53D6\u7684\u7528\u91CF",
      unit: () => " Token",
      unknown: "\u672A\u77E5\u6A21\u578B",
      unknownProvider: "\u672A\u77E5\u670D\u52A1\u5546"
    },
    en: {
      title: "Session usage",
      main: "Main agent",
      sub: "Subagents",
      model: "Model",
      input: "Input",
      output: "Output",
      total: "Total",
      share: "Share",
      none: "No usage recorded",
      loading: "Reading usage\u2026",
      partial: "Some usage is missing. Only recorded tokens are shown.",
      failed: "Session usage unavailable. Retrying\u2026",
      stale: "Retrying. Showing the last recorded usage.",
      unit: (n) => n === 1 ? " token" : " tokens",
      unknown: "Unknown model",
      unknownProvider: "Unknown provider"
    }
  };
  function messages(locale) {
    return /^zh(?:-|$)/i.test(locale) ? dict.zh : dict.en;
  }

  // src/client/UsageMeter.tsx
  var React2 = __toESM(__require("react"), 1);

  // src/client/format.ts
  var compact = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2
  });
  var number = (n) => n == null ? "\u2014" : compact.format(n);
  var pct = (n) => n > 0 && n < 1e-3 ? "<0.1%" : `${+(100 * n).toFixed(1)}%`;
  function ambiguousModels(rows) {
    const seen = /* @__PURE__ */ new Set();
    const repeated = /* @__PURE__ */ new Set();
    for (const { model } of rows) {
      if (seen.has(model)) repeated.add(model);
      seen.add(model);
    }
    return repeated;
  }

  // src/client/useStatDialog.ts
  var import_react = __require("react");
  function useStatDialog() {
    const [open, setOpen] = (0, import_react.useState)(false);
    const triggerRef = (0, import_react.useRef)(null);
    const panelRef = (0, import_react.useRef)(null);
    const keyboardOpen = (0, import_react.useRef)(false);
    const id = (0, import_react.useId)().replace(/[^\w-]/g, "");
    function toggle(keyboard) {
      keyboardOpen.current = keyboard;
      setOpen((previous) => !previous);
    }
    (0, import_react.useEffect)(() => {
      const trigger = triggerRef.current;
      if (!open || !trigger) return;
      const doc = trigger.ownerDocument;
      if (keyboardOpen.current) panelRef.current?.focus();
      const dismissOutside = (event) => {
        const path = event.composedPath();
        const panel = panelRef.current;
        if (path.includes(trigger) || panel && path.includes(panel)) return;
        setOpen(false);
      };
      function escape(event) {
        if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
        setOpen(false);
        if (panelRef.current?.contains(doc.activeElement)) triggerRef.current?.focus();
      }
      doc.addEventListener("pointerdown", dismissOutside, true);
      doc.addEventListener("click", dismissOutside, true);
      doc.addEventListener("keydown", escape);
      return () => {
        doc.removeEventListener("pointerdown", dismissOutside, true);
        doc.removeEventListener("click", dismissOutside, true);
        doc.removeEventListener("keydown", escape);
      };
    }, [open]);
    return { open, toggle, triggerRef, panelRef, anchorName: `--dsu-${id}`, panelId: `dsu-${id}` };
  }

  // src/client/UsagePanel.tsx
  var React = __toESM(__require("react"), 1);

  // src/shared/usage.ts
  function routeKey({ provider, model }) {
    return JSON.stringify([provider, model]);
  }

  // src/client/UsagePanel.tsx
  var TONES = [
    "var(--dsu-tone-1)",
    "var(--dsu-tone-2)",
    "var(--dsu-tone-3)",
    "var(--dsu-tone-4)"
  ];
  var COLUMNS = ["model", "input", "output", "total", "share"];
  function UsageIcon({ size = 14 }) {
    return /* @__PURE__ */ React.createElement(
      "svg",
      {
        className: "dsu-icon",
        width: size,
        height: size,
        viewBox: "0 0 20 20",
        fill: "none",
        "aria-hidden": "true",
        focusable: "false"
      },
      /* @__PURE__ */ React.createElement(
        "path",
        {
          d: "M4 15V10M10 15V4M16 15V7",
          stroke: "currentColor",
          strokeWidth: 2.8,
          strokeLinecap: "round"
        }
      )
    );
  }
  function UsagePanel({ t, value }) {
    const total = value?.total;
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "dsu-title" }, /* @__PURE__ */ React.createElement("span", { className: "dsu-title-label" }, /* @__PURE__ */ React.createElement(UsageIcon, null), /* @__PURE__ */ React.createElement("span", null, t.title)), total != null && /* @__PURE__ */ React.createElement("span", { className: "dsu-title-total" }, number(total), t.unit(total))), /* @__PURE__ */ React.createElement("div", { className: "dsu-title-rule", "aria-hidden": "true" }), value !== void 0 && total != null ? /* @__PURE__ */ React.createElement(UsageDetails, { t, value, total }) : /* @__PURE__ */ React.createElement("p", { className: "dsu-empty", role: "status" }, value === void 0 ? t.loading : value.failed ? t.failed : value.incomplete ? t.partial : t.none));
  }
  function UsageDetails({ t, value, total }) {
    const showProvider = ambiguousModels(value.rows);
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("dl", { className: "dsu-breakdown" }, /* @__PURE__ */ React.createElement("dt", null, t.main), /* @__PURE__ */ React.createElement("dd", null, number(value.main)), /* @__PURE__ */ React.createElement("dt", null, t.sub), /* @__PURE__ */ React.createElement("dd", null, number(value.children))), value.failed && /* @__PURE__ */ React.createElement("p", { className: "dsu-note", role: "status" }, t.stale), value.incomplete && /* @__PURE__ */ React.createElement("p", { className: "dsu-note", role: "status" }, t.partial), total > 0 && /* @__PURE__ */ React.createElement("div", { className: "dsu-bar", "aria-hidden": "true" }, value.rows.map(
      (row, index) => row.total > 0 ? /* @__PURE__ */ React.createElement(
        "span",
        {
          key: routeKey(row),
          style: {
            flexGrow: row.total,
            background: TONES[index % TONES.length]
          }
        }
      ) : null
    )), /* @__PURE__ */ React.createElement("div", { className: "dsu-table-wrap" }, /* @__PURE__ */ React.createElement("table", { className: "dsu-table", "aria-label": t.title }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, COLUMNS.map((column) => /* @__PURE__ */ React.createElement("th", { scope: "col", key: column }, t[column])))), /* @__PURE__ */ React.createElement("tbody", null, value.rows.map((row, index) => /* @__PURE__ */ React.createElement("tr", { key: routeKey(row) }, /* @__PURE__ */ React.createElement("th", { scope: "row" }, /* @__PURE__ */ React.createElement(
      "i",
      {
        className: "dsu-dot",
        "aria-hidden": "true",
        style: { background: TONES[index % TONES.length] }
      }
    ), row.model || t.unknown, showProvider.has(row.model) && /* @__PURE__ */ React.createElement("small", { className: "dsu-provider" }, row.provider || t.unknownProvider)), /* @__PURE__ */ React.createElement("td", null, number(row.input)), /* @__PURE__ */ React.createElement("td", null, number(row.output)), /* @__PURE__ */ React.createElement("td", null, number(row.total)), /* @__PURE__ */ React.createElement("td", null, total > 0 ? pct(row.total / total) : "\u2014")))))));
  }

  // src/client/UsageMeter.tsx
  function UsageMeter({ t, value, Portal }) {
    const { open, toggle, triggerRef, panelRef, anchorName, panelId } = useStatDialog();
    const total = value?.total;
    const status = value?.failed ? total == null ? t.failed : t.stale : value?.incomplete ? t.partial : "";
    const reading = total == null ? t.title : number(total) + t.unit(total);
    const label = [
      t.title,
      total == null ? "" : total.toLocaleString() + t.unit(total),
      status
    ].filter(Boolean).join(" \xB7 ");
    return /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement(
      "button",
      {
        type: "button",
        ref: triggerRef,
        className: "dsu-button",
        style: { anchorName },
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        "aria-controls": open ? panelId : void 0,
        "aria-label": label,
        onClick: (event) => toggle(event.detail === 0)
      },
      /* @__PURE__ */ React2.createElement(UsageIcon, { size: 14 }),
      reading,
      status === "" ? null : " *"
    ), open && /* @__PURE__ */ React2.createElement(Portal, null, /* @__PURE__ */ React2.createElement(
      "div",
      {
        ref: panelRef,
        id: panelId,
        className: "dsu-panel",
        role: "dialog",
        "aria-label": t.title,
        tabIndex: -1,
        style: { positionAnchor: anchorName }
      },
      /* @__PURE__ */ React2.createElement(UsagePanel, { t, value })
    )));
  }

  // src/shared/protocol.ts
  var channel = "/dsh-session-usage";

  // src/client/watch.ts
  var empty = { main: null, children: null, total: null, incomplete: false, rows: [] };
  function watch(rpc, sessionId, notify) {
    let revision;
    let last = empty;
    let timer;
    let request;
    async function read() {
      request = new AbortController();
      const { signal } = request;
      let delay = 150;
      try {
        const response = await rpc.call(channel, "read", { sessionId, revision }, signal);
        if (signal.aborted) return;
        if (!response.ok) throw new Error("Usage unavailable");
        if (response.value.revision !== revision) {
          revision = response.value.revision;
          last = response.value;
          notify(last);
        }
      } catch {
        if (signal.aborted) return;
        revision = void 0;
        delay = 5e3;
        notify({ ...last, failed: true });
      }
      if (!signal.aborted) timer = setTimeout(read, delay);
    }
    void read();
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }

  // src/client/usage.css
  var usage_default = "/* Session usage meter and its trigger-anchored dialog.\n   Surfaces, borders and text come from DSH theme variables only. */\n\n.dsu-icon {\n  flex: none;\n}\n\n.dsu-button {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  box-sizing: border-box;\n  max-width: 100%;\n  cursor: pointer;\n  white-space: nowrap;\n  background: transparent;\n  border: 0;\n  border-radius: var(--dsw-radius-sm, 6px);\n  font: inherit;\n  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);\n  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));\n  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));\n  font-variant-numeric: tabular-nums;\n  padding: 1px 8px;\n}\n\n.dsu-button[aria-expanded='true'] {\n  color: var(--dsw-alias-label-secondary);\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n\n@media (hover: hover) {\n  .dsu-button:hover {\n    color: var(--dsw-alias-label-secondary);\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n\n.dsu-button:focus-visible {\n  outline: 2px solid var(--dsw-alias-brand-primary);\n}\n\n/* Dialog surface: same material as the host's native stat dialog. */\n.dsu-panel {\n  position: fixed;\n  z-index: 1100;\n  box-sizing: border-box;\n  --dsu-width: min(440px, calc(100vw - 24px));\n  width: var(--dsu-width);\n  max-height: calc(100vh - 24px);\n  --dsu-top: max(12px, var(--dsh-frame-overlay-top, 12px));\n  max-height: calc(100dvh - 12px - var(--dsu-top));\n  text-align: left;\n  white-space: normal;\n  overflow-x: hidden;\n  overflow-y: auto;\n  padding: 16px;\n  margin: 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 12px;\n  line-height: 1.5;\n  font-variant-numeric: tabular-nums;\n  cursor: default;\n  container-type: inline-size;\n  border: 0;\n  border-radius: var(--dsw-radius-lg, 14px);\n  background: var(--dsw-specific-menu, var(--dsw-alias-bg-overlay));\n  backdrop-filter: var(--dsw-menu-backdrop-filter, none);\n  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);\n  box-shadow: var(--dsw-elevation-prominent, none);\n  /* Share-bar and table-dot palette. Mixing with the theme overlay keeps\n     each tone legible on both light and dark dialog surfaces. */\n  --dsu-tone-1: color-mix(in srgb, var(--dsw-alias-brand-primary) 52%, var(--dsw-alias-bg-overlay));\n  --dsu-tone-2: color-mix(in srgb, var(--dsw-alias-state-success-primary) 48%, var(--dsw-alias-bg-overlay));\n  --dsu-tone-3: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 51%, var(--dsw-alias-bg-overlay));\n  --dsu-tone-4: color-mix(in srgb, var(--dsw-alias-label-secondary) 50%, var(--dsw-alias-bg-overlay));\n  /* Placement fallback when anchor positioning is unavailable: stay inside\n     the viewport above the composer's bottom edge. */\n  inset: auto 12px 12px auto;\n}\n\n/* Keep the trigger accessible even when neither horizontal alignment fits. */\n@supports (anchor-name: --dsu) and (position-anchor: --dsu) and (bottom: anchor(top)) and (position-try-fallbacks: --dsu) {\n  .dsu-panel {\n    top: var(--dsu-top);\n    right: 12px;\n    bottom: calc(anchor(top) + 8px);\n    left: anchor(left);\n    height: fit-content;\n    align-self: end;\n    justify-self: start;\n    position-try-fallbacks: --dsu-above-end, --dsu-below, --dsu-viewport;\n  }\n}\n\n@position-try --dsu-above-end {\n  left: 12px;\n  justify-self: end;\n}\n\n@position-try --dsu-below {\n  top: calc(anchor(bottom) + 8px);\n  bottom: 12px;\n  left: 12px;\n  align-self: start;\n  justify-self: end;\n}\n\n@position-try --dsu-viewport {\n  inset: var(--dsu-top) 12px 12px;\n  align-self: start;\n  justify-self: end;\n}\n\n.dsu-panel:focus-visible {\n  outline: 2px solid var(--dsw-alias-brand-primary);\n  outline-offset: -2px;\n}\n\n.dsu-title {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  margin-bottom: 8px;\n  color: var(--dsw-alias-label-primary);\n  font-weight: 500;\n}\n\n.dsu-title-label {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.dsu-title-label > span {\n  overflow-wrap: anywhere;\n}\n\n.dsu-title-total {\n  flex: none;\n  white-space: nowrap;\n  font-variant-numeric: tabular-nums;\n}\n\n.dsu-title-rule {\n  margin-bottom: 10px;\n  border-top: 0.5px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));\n}\n\n.dsu-breakdown {\n  display: grid;\n  grid-template-columns: minmax(76px, auto) minmax(0, 1fr);\n  gap: 6px 16px;\n  margin: 0 0 16px;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.dsu-breakdown dt,\n.dsu-breakdown dd {\n  min-width: 0;\n  margin: 0;\n}\n\n.dsu-breakdown dd {\n  color: var(--dsw-alias-label-secondary);\n  font-variant-numeric: tabular-nums;\n  text-align: right;\n}\n\n.dsu-empty,\n.dsu-note {\n  margin: 0;\n  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));\n}\n\n.dsu-note {\n  margin-bottom: 10px;\n}\n\n.dsu-bar {\n  display: flex;\n  overflow: hidden;\n  gap: 2px;\n  height: 4px;\n  margin: 0 0 10px;\n  border-radius: 4px;\n}\n\n.dsu-bar > span {\n  flex-basis: 0;\n}\n\n.dsu-table-wrap {\n  overflow-x: auto;\n}\n\n.dsu-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 12px;\n  text-align: right;\n  white-space: nowrap;\n}\n\n.dsu-table :is(th, td) {\n  padding: 7px 0 7px 9px;\n  text-align: right;\n  border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 60%, transparent);\n}\n\n.dsu-table th {\n  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));\n  font-weight: 400;\n}\n\n.dsu-table th:first-child {\n  padding-left: 0;\n  text-align: left;\n  white-space: normal;\n  overflow-wrap: anywhere;\n  min-width: 5em;\n}\n\n.dsu-table tbody th {\n  color: inherit;\n}\n\n.dsu-table tbody tr:last-child :is(th, td) {\n  border-bottom: 0;\n}\n\n.dsu-provider {\n  display: block;\n  margin-inline-start: 13px;\n  font-size: 11px;\n  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));\n  overflow-wrap: anywhere;\n}\n\n.dsu-dot {\n  display: inline-block;\n  width: 7px;\n  height: 7px;\n  margin-inline-end: 6px;\n  border-radius: 50%;\n}\n\n/* Narrow dialog: each model keeps one row, with the model name spanning the\n   full width above its three counts and share. */\n@container (max-width: 370px) {\n  .dsu-table,\n  .dsu-table thead,\n  .dsu-table tbody {\n    display: block;\n  }\n\n  .dsu-table tr {\n    display: grid;\n    grid-template-columns: repeat(3, minmax(0, 1fr)) 48px;\n    column-gap: 6px;\n  }\n\n  .dsu-table th:first-child {\n    grid-column: 1 / -1;\n    border: 0;\n    padding-bottom: 0;\n  }\n\n  .dsu-table thead th:first-child {\n    position: absolute;\n    clip-path: inset(50%);\n  }\n\n  .dsu-table :is(td, th) {\n    padding-left: 0;\n    white-space: normal;\n    overflow-wrap: anywhere;\n  }\n\n  .dsu-table :is(td:first-of-type, th:nth-child(2)) {\n    text-align: left;\n  }\n}\n";

  // src/client/index.tsx
  var inject = ["slots", "locale", "connection"];
  function apply(ctx) {
    if (!ctx.connection.isLoopback) return;
    const subscribe = (listener) => ctx.locale.subscribe(listener);
    const snapshot = () => messages(ctx.locale.getSnapshot().active);
    function SessionUsage({ sessionId, useDocumentPortal }) {
      const Portal = useDocumentPortal();
      const t = React3.useSyncExternalStore(subscribe, snapshot);
      const [value, setValue] = React3.useState();
      React3.useEffect(() => watch(ctx.connection.rpc, sessionId, setValue), [sessionId]);
      return /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("style", null, usage_default), /* @__PURE__ */ React3.createElement(UsageMeter, { t, value, Portal }));
    }
    function Dock(props) {
      return /* @__PURE__ */ React3.createElement(SessionUsage, { key: props.sessionId, ...props });
    }
    const name = "conversation.composer.dock";
    ctx.slots.inject(
      name,
      () => ctx.slots.register({ name, id: "usage", order: 1, priority: -10 }, Dock)
    );
  }
  return __toCommonJS(client_exports);
})();
return sessionUsage; } });
