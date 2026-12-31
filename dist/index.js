// src/shared/usage.ts
function routeKey({ provider, model }) {
  return JSON.stringify([provider, model]);
}

// src/host/usage.ts
function valid(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function add(rows, row) {
  const key = routeKey(row);
  const prev = rows.get(key);
  rows.set(
    key,
    prev ? {
      ...row,
      input: prev.input + row.input,
      output: prev.output + row.output,
      total: prev.total + row.total
    } : row
  );
}
function markMissing(state) {
  return state.missing ? state : { ...state, missing: true };
}
var definition = {
  // Old per-model snapshots cannot be split; rebuild from original events.
  key: "dsh-session-usage-v2",
  init: (_context, cut) => ({ cut, rows: [], missing: false }),
  apply(state, event) {
    if (event.seq < state.cut || event.type !== "assistant/message") return state;
    const usage = event.data?.usage ?? {};
    const {
      inputTokens: i,
      outputTokens: o,
      cacheReadTokens: r = 0,
      cacheWriteTokens: w = 0,
      totalTokens: t
    } = usage;
    if (!valid(i) || !valid(o) || !valid(r) || !valid(w)) return markMissing(state);
    const input = i + r + w;
    const total = t ?? input + o;
    if (!valid(input) || !valid(total) || total !== input + o) return markMissing(state);
    const source = event.data?.message?.source;
    const model = typeof source?.model === "string" ? source.model.trim() : "";
    const provider = typeof source?.provider === "string" ? source.provider.trim() : "";
    const rows = new Map(state.rows.map((row) => [routeKey(row), row]));
    add(rows, { provider, model, input, output: o, total });
    return { ...state, rows: [...rows.values()] };
  }
};
function aggregate(root, states, incomplete) {
  const rows = /* @__PURE__ */ new Map();
  let main = null;
  let children = states.size === 1 && !incomplete ? 0 : null;
  let isIncomplete = incomplete;
  for (const [id, state] of states) {
    if (!state || state.missing) isIncomplete = true;
    for (const row of state?.rows ?? []) {
      add(rows, row);
      if (id === root) main = (main ?? 0) + row.total;
      else children = (children ?? 0) + row.total;
    }
  }
  const total = rows.size ? (main ?? 0) + (children ?? 0) : null;
  return {
    main,
    children,
    total,
    incomplete: isIncomplete,
    rows: [...rows.values()].sort((a, b) => b.total - a.total)
  };
}

// src/shared/protocol.ts
var channel = "/dsh-session-usage";

// src/host/index.js
var inject = ["sessionData", "sessionQuery", "subagents"];
async function apply(ctx) {
  const handle = await ctx.sessionData.register(definition);
  const life = new AbortController(), trees = /* @__PURE__ */ new Map();
  let version = Date.now() * 1e3;
  const mark = (tree) => {
    tree.version = ++version;
    for (const wake of tree.waiters) wake();
  };
  ctx.on("session/event", (session, event) => {
    if (event.type !== "assistant/message" && event.type !== "subagent/catalog") return;
    for (const tree of trees.values()) {
      if (!tree.states.has(session.id) && !tree.scanning) continue;
      if (event.type === "subagent/catalog" || !tree.states.has(session.id)) tree.scan = true;
      else tree.dirty.add(session.id);
      mark(tree);
    }
  });
  function wait(tree, signal) {
    return new Promise((resolve) => {
      const timer = setTimeout(done, 22e3);
      function done() {
        clearTimeout(timer);
        signal.removeEventListener("abort", done);
        tree.waiters.delete(done);
        resolve();
      }
      tree.waiters.add(done);
      signal.addEventListener("abort", done, { once: true });
      if (signal.aborted) done();
    });
  }
  async function refresh(tree, root) {
    const signal = life.signal;
    const revision = tree.version;
    if (tree.scan) {
      tree.scan = false;
      tree.scanning = true;
      try {
        const members = await ctx.subagents.listDescendants(root, signal);
        const ids = /* @__PURE__ */ new Set([root]);
        tree.partial = false;
        for (const m of members) {
          if (m.kind === "child" && m.mode !== "external") ids.add(m.id);
          else tree.partial = true;
        }
        tree.states = new Map([...ids].map((id) => [id, tree.states.get(id)]));
      } catch {
        tree.partial = true;
      } finally {
        tree.scanning = false;
      }
      tree.dirty = new Set(tree.states.keys());
    }
    const dirty = tree.dirty;
    tree.dirty = /* @__PURE__ */ new Set();
    for (const id of dirty) {
      signal.throwIfAborted();
      if (!tree.states.has(id)) continue;
      try {
        const observation = await ctx.sessionQuery.observeSession(id, {
          projectionMode: "none",
          signal
        });
        try {
          tree.states.set(id, handle.stateOf(observation.data));
        } finally {
          observation[Symbol.dispose]();
        }
      } catch {
        tree.states.set(id, void 0);
      }
    }
    tree.result = { revision, ...aggregate(root, tree.states, tree.partial) };
    tree.retry = tree.partial || [...tree.states.values()].includes(void 0);
    return tree.result;
  }
  const failure = {
    ok: false,
    error: { code: "usage/unavailable", message: "Unavailable", details: {} }
  };
  const handleUsageRead = async (endpoint, payload, abort, peer) => {
    const root = payload?.sessionId;
    if (peer?.principal?.kind !== "owner" || endpoint !== "read" || typeof root !== "string" || !/^[A-Za-z0-9_-][A-Za-z0-9._:-]{0,255}$/.test(root))
      return failure;
    const signal = AbortSignal.any([life.signal, abort]);
    let tree = trees.get(root);
    if (!tree) {
      tree = {
        scan: true,
        states: /* @__PURE__ */ new Map([[root, void 0]]),
        dirty: /* @__PURE__ */ new Set(),
        waiters: /* @__PURE__ */ new Set(),
        version: ++version,
        users: 0
      };
      trees.set(root, tree);
    }
    tree.users++;
    clearTimeout(tree.expire);
    try {
      if (tree.version === payload.revision) await wait(tree, signal);
      signal.throwIfAborted();
      if (!tree.pending && tree.result?.revision === tree.version && tree.retry) {
        tree.scan = true;
        mark(tree);
      }
      if (!tree.pending && tree.result?.revision !== tree.version) {
        tree.pending = refresh(tree, root).finally(() => {
          tree.pending = null;
        });
      }
      const value = await (tree.pending ?? tree.result);
      return { ok: true, value };
    } catch {
      return failure;
    } finally {
      if (!--tree.users && !life.signal.aborted)
        tree.expire = setTimeout(() => trees.delete(root), 3e4);
    }
  };
  ctx.inject(["connection", "webServer"], (scope) => {
    scope.connection.rpc.handle(channel, handleUsageRead);
  });
  ctx.effect(() => () => {
    life.abort();
    for (const t of trees.values()) clearTimeout(t.expire);
    trees.clear();
  });
}
export {
  apply,
  inject
};
