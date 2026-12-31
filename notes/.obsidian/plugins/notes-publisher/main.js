/*
 * Notes Publisher: a small, self-written Obsidian plugin (no build step).
 *
 * Publishes this vault's notes to GitHub (`main`); Vercel then rebuilds the site.
 * Two engines, chosen automatically:
 *
 * - git (Mac): the vault is the notes/ folder of a git checkout. Uses the Mac's
 *   own `git` and its GitHub login. Commits ONLY notes/ and pushes to main.
 * - GitHub API (iPhone, or any vault that is not a git checkout): syncs the vault
 *   with notes/ on GitHub through api.github.com, using a token that is stored
 *   only on this device (Obsidian local storage), never in a vault file.
 *
 * Each published note gets `updated: <now>` in its frontmatter (and `date:` if it
 * has none), so the site can sort by latest update. It talks to nothing except git / api.github.com.
 */
const { Plugin, Notice, PluginSettingTab, Setting, Platform, requestUrl } = require("obsidian");

const CHECK_EVERY_MS = 30 * 1000;
const RETRY_AFTER_MS = 5 * 60 * 1000;
const PULL_THROTTLE_MS = 60 * 1000;
const TOKEN_KEY = "notes-publisher-token";
const STATE_KEY = "notes-publisher-sync-state";
const DEFAULTS = {
  autoPublish: true,
  quietMinutes: 2,
  pullOnStart: true,
  mode: "auto", // auto | git | github
  owner: "infinityp913",
  repo: "ananthp",
  branch: "main",
  folder: "notes",
};

const stamp = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

// Notes the site publishes: Markdown, not README, not in a "_" or "." folder.
const isNote = (p) => /\.md$/i.test(p) && !/(^|\/)readme\.md$/i.test(p) && !p.split("/").some((seg) => /^[._]/.test(seg));

// Return the note with `date: <date>` added to its frontmatter, or null when
// it already has a date (or `created:`). Changes only that one line.
function addDate(text, date) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  if (lines[0].trim() === "---") {
    const end = lines.findIndex((l, i) => i > 0 && l.trim() === "---");
    if (end > 0) {
      const fm = lines.slice(1, end);
      if (fm.some((l) => /^(date|created)\s*:\s*\S/.test(l))) return null;
      const empty = fm.findIndex((l) => /^date\s*:\s*$/.test(l));
      if (empty >= 0) lines[empty + 1] = `date: ${date}`;
      else lines.splice(1, 0, `date: ${date}`);
      return lines.join(eol);
    }
  }
  return `---${eol}date: ${date}${eol}---${eol}${eol}${text}`;
}

// Return the note with `updated: <now>` set, and `date:` added if missing.
function stampNote(text, now) {
  const dated = addDate(text, now.slice(0, 10)) ?? text;
  const eol = dated.includes("\r\n") ? "\r\n" : "\n";
  const lines = dated.split(/\r?\n/);
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === "---");
  const at = lines.findIndex((l, i) => i < end && /^updated\s*:/.test(l));
  if (at >= 0) lines[at] = `updated: ${now}`;
  else lines.splice(end, 0, `updated: ${now}`);
  return lines.join(eol);
}

// ---------------------------------------------------------------- git (Mac)

class GitEngine {
  constructor(plugin) {
    this.plugin = plugin;
    this.kind = "git";
    this.path = require("path");
    this.fs = require("fs");
    this.execFile = require("child_process").execFile;
    // GUI apps on macOS get a short PATH; add the usual git locations.
    this.env = {
      ...process.env,
      PATH: ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin", process.env.PATH || ""].join(":"),
      GIT_TERMINAL_PROMPT: "0", // fail instead of waiting for a password prompt
    };
  }

  git(args, { raw = false } = {}) {
    return new Promise((resolve, reject) => {
      this.execFile("git", args, { cwd: this.root, env: this.env, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (!err) return resolve(raw ? stdout : stdout.trim());
        const detail = (stderr || err.message).trim();
        const lines = detail.split("\n").filter((l) => /fatal|error|denied|rejected|could not/i.test(l));
        err.detail = detail; // full output goes to the developer console
        err.message = `git ${args[0]}: ${(lines[lines.length - 1] || detail.split("\n").pop()).slice(0, 160)}`;
        reject(err);
      });
    });
  }

  async init() {
    const vault = this.plugin.app.vault.adapter.getBasePath();
    this.root = vault;
    this.root = await this.git(["rev-parse", "--show-toplevel"]);
    this.folder = this.path.relative(this.root, vault) || ".";
  }

  get branch() {
    return this.plugin.settings.branch;
  }

  // A reason to skip, or null when it is safe to commit and push.
  async blocked() {
    const branch = await this.git(["rev-parse", "--abbrev-ref", "HEAD"]);
    if (branch !== this.branch) return `the repo is on '${branch}', not ${this.branch}`;
    const gitDir = this.path.resolve(this.root, await this.git(["rev-parse", "--git-dir"]));
    for (const marker of ["rebase-merge", "rebase-apply", "MERGE_HEAD"]) {
      if (this.fs.existsSync(this.path.join(gitDir, marker))) return "a merge or rebase is in progress";
    }
    return null;
  }

  async pullRebase() {
    try {
      await this.git(["pull", "--rebase", "--autostash", "origin", this.branch]);
    } catch (e) {
      await this.git(["rebase", "--abort"]).catch(() => {});
      e.message =
        "could not pull from GitHub (a conflict, or no network). Your notes are committed locally. " +
        "To fix a conflict, run 'git pull --rebase' in the repo.";
      throw e;
    }
  }

  async pull() {
    const reason = await this.blocked();
    if (reason) return { status: "paused", notice: `Notes: not pulled, ${reason}.`, manualOnly: true };
    await this.pullRebase();
    return { status: "up to date", notice: "Notes: up to date.", manualOnly: true };
  }

  // Vault paths of new or modified (not deleted) files under the notes folder.
  async changedNotes() {
    // raw: trimming would eat the leading space of the first " M path" entry.
    const out = await this.git(["status", "--porcelain", "-z", "--untracked-files=all", "--", this.folder], { raw: true });
    const entries = out.split("\0").filter(Boolean);
    const paths = [];
    for (let i = 0; i < entries.length; i++) {
      const code = entries[i].slice(0, 2);
      const repoPath = entries[i].slice(3);
      if (/[RC]/.test(code)) i++; // the next entry is the old name
      if (code.includes("D")) continue;
      const rel = this.path.relative(this.folder, repoPath);
      if (!rel.startsWith("..")) paths.push(rel.split(this.path.sep).join("/"));
    }
    return paths;
  }

  async publish() {
    const reason = await this.blocked();
    if (reason) return { status: "paused", notice: `Notes: not published, ${reason}.`, manualOnly: true };
    const dirty = (await this.git(["status", "--porcelain", "--", this.folder])) !== "";
    const ahead = Number(await this.git(["rev-list", "--count", `origin/${this.branch}..HEAD`]).catch(() => "0"));
    if (!dirty && ahead === 0) return { status: "up to date", notice: "Notes: nothing to publish.", manualOnly: true };

    if (dirty) {
      await this.plugin.stampNotes(await this.changedNotes());
      await this.git(["add", "-A", "--", this.folder]);
      await this.git(["commit", "-m", `notes: update ${stamp()}`, "--", this.folder]);
    }
    await this.pullRebase();
    await this.git(["push", "origin", this.branch]);
    return { status: `published ${stamp().slice(11)}`, notice: "Notes published. The site updates in about a minute." };
  }
}

// ------------------------------------------------- GitHub API (iPhone, etc.)

function sha1(bytes) {
  const len = bytes.length;
  const total = ((len + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor((len * 8) / 0x100000000));
  dv.setUint32(total - 4, (len * 8) >>> 0);
  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
  const w = new Uint32Array(80);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 80; i++) {
      const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = (x << 1) | (x >>> 31);
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      let f, k;
      if (i < 20) (f = (b & c) | (~b & d)), (k = 0x5a827999);
      else if (i < 40) (f = b ^ c ^ d), (k = 0x6ed9eba1);
      else if (i < 60) (f = (b & c) | (b & d) | (c & d)), (k = 0x8f1bbcdc);
      else (f = b ^ c ^ d), (k = 0xca62c1d6);
      const t = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = ((b << 30) | (b >>> 2)) >>> 0;
      b = a;
      a = t;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }
  return [h0, h1, h2, h3, h4].map((h) => h.toString(16).padStart(8, "0")).join("");
}

// The id git gives a file's content, so local files compare with GitHub's tree.
function gitBlobSha(bytes) {
  const header = new TextEncoder().encode(`blob ${bytes.length}\0`);
  const all = new Uint8Array(header.length + bytes.length);
  all.set(header);
  all.set(bytes, header.length);
  return sha1(all);
}

function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(b64) {
  const s = atob(b64.replace(/\s/g, ""));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

const syncable = (p) => p && !p.split("/").some((seg) => seg.startsWith("."));
const toBuffer = (bytes) => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

class GitHubEngine {
  constructor(plugin) {
    this.plugin = plugin;
    this.kind = "github";
  }

  async init() {}

  get s() {
    return this.plugin.settings;
  }

  get prefix() {
    const f = (this.s.folder || "").replace(/^\/+|\/+$/g, "");
    return f && f !== "." ? `${f}/` : "";
  }

  async api(method, path, body) {
    const token = this.plugin.getToken();
    if (!token) throw new Error("add a GitHub token in Settings → Notes Publisher.");
    const res = await requestUrl({
      url: `https://api.github.com/repos/${this.s.owner}/${this.s.repo}${path}`,
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      throw: false,
    });
    let json = null;
    try {
      json = res.json;
    } catch (_) {
      /* not JSON */
    }
    if (res.status >= 400) {
      const why = (json && json.message) || `HTTP ${res.status}`;
      const msg =
        res.status === 401
          ? "GitHub rejected the token. Paste a new one in Settings → Notes Publisher."
          : res.status === 403 && !/rate limit/i.test(why)
          ? "the token has no write access. It needs Contents: Read and write on the repo."
          : res.status === 404
          ? `GitHub cannot find ${this.s.owner}/${this.s.repo} (branch ${this.s.branch}), or the token cannot see it.`
          : `GitHub: ${why}`;
      const err = new Error(msg);
      err.status = res.status;
      err.detail = why;
      throw err;
    }
    return json;
  }

  loadState() {
    return this.plugin.loadLocal(STATE_KEY);
  }

  saveState(state) {
    this.plugin.saveLocal(STATE_KEY, state);
  }

  async readRemote() {
    const ref = await this.api("GET", `/git/ref/heads/${this.s.branch}`);
    const head = ref.object.sha;
    const commit = await this.api("GET", `/git/commits/${head}`);
    const tree = await this.api("GET", `/git/trees/${commit.tree.sha}?recursive=1`);
    const files = new Map();
    for (const e of tree.tree) {
      if (e.type !== "blob" || !e.path.startsWith(this.prefix)) continue;
      const rel = e.path.slice(this.prefix.length);
      if (syncable(rel)) files.set(rel, e.sha);
    }
    return { head, treeSha: commit.tree.sha, files };
  }

  async readLocal() {
    const vault = this.plugin.app.vault;
    const files = new Map();
    const bytes = new Map();
    for (const f of vault.getFiles()) {
      if (!syncable(f.path)) continue;
      const b = new Uint8Array(await vault.readBinary(f));
      files.set(f.path, gitBlobSha(b));
      bytes.set(f.path, b);
    }
    return { files, bytes };
  }

  async writeLocal(path, bytes) {
    const vault = this.plugin.app.vault;
    this.plugin.writing.add(path);
    try {
      const existing = vault.getAbstractFileByPath(path);
      if (existing) return await vault.modifyBinary(existing, toBuffer(bytes));
      const dir = path.split("/").slice(0, -1).join("/");
      if (dir && !vault.getAbstractFileByPath(dir)) await vault.createFolder(dir).catch(() => {});
      await vault.createBinary(path, toBuffer(bytes));
    } finally {
      setTimeout(() => this.plugin.writing.delete(path), 2000);
    }
  }

  async removeLocal(path) {
    const vault = this.plugin.app.vault;
    const file = vault.getAbstractFileByPath(path);
    if (!file) return;
    this.plugin.writing.add(path);
    try {
      await vault.trash(file, false); // goes to the vault's .trash folder
    } finally {
      setTimeout(() => this.plugin.writing.delete(path), 2000);
    }
  }

  async download(path, sha) {
    if (sha === null) return this.removeLocal(path);
    const blob = await this.api("GET", `/git/blobs/${sha}`);
    await this.writeLocal(path, fromBase64(blob.content));
  }

  conflictPath(path) {
    const slash = path.lastIndexOf("/");
    const dot = path.lastIndexOf(".");
    const cut = dot > slash ? dot : path.length;
    return `${path.slice(0, cut)} (phone conflict ${stamp().replace(":", ".")})${path.slice(cut)}`;
  }

  pull() {
    return this.sync(false);
  }

  publish() {
    return this.sync(true);
  }

  // Three-way sync of the vault with notes/ on GitHub.
  // base = each file's content id at the last successful sync (per device).
  async sync(upload, attempt = 1) {
    const remote = await this.readRemote();
    let local = await this.readLocal();
    const saved = this.loadState();
    const firstSync = !saved;
    const base = saved ? { ...saved.files } : {};
    const ignored = saved && saved.ignored ? { ...saved.ignored } : {};

    // Stamp the notes about to be published. Skip ones GitHub already has: a new stamp would look like a conflict.
    if (upload && !firstSync) {
      const changed = [...local.files].filter(([p, sha]) => sha !== base[p] && sha !== remote.files.get(p) && ignored[p] !== sha).map(([p]) => p);
      if (await this.plugin.stampNotes(changed)) local = await this.readLocal();
    }
    const uploads = new Map(); // path -> bytes (null = delete)
    let downloaded = 0;
    let conflicts = 0;

    const paths = new Set([...remote.files.keys(), ...local.files.keys(), ...Object.keys(base)]);
    for (const p of paths) {
      const L = local.files.has(p) ? local.files.get(p) : null;
      const R = remote.files.has(p) ? remote.files.get(p) : null;
      const B = p in base ? base[p] : null;

      // Notes that were on this device before the first sync stay local until edited.
      if (ignored[p] !== undefined) {
        if (L === ignored[p] && R === null) continue;
        delete ignored[p];
      }
      if (L === R) {
        if (L === null) delete base[p];
        else base[p] = L;
        continue;
      }
      const localChanged = L !== B;
      const remoteChanged = R !== B;

      if (!localChanged) {
        await this.download(p, R);
        downloaded++;
        if (R === null) delete base[p];
        else base[p] = R;
      } else if (firstSync && R === null) {
        ignored[p] = L;
      } else if (!remoteChanged || R === null) {
        if (upload) uploads.set(p, L === null ? null : local.bytes.get(p));
      } else if (L === null) {
        await this.download(p, R); // deleted here, changed on GitHub: keep GitHub's
        downloaded++;
        base[p] = R;
      } else {
        // Changed on both sides: keep GitHub's version, save this device's as a copy.
        const copy = this.conflictPath(p);
        const mine = local.bytes.get(p);
        await this.download(p, R);
        await this.writeLocal(copy, mine);
        base[p] = R;
        if (upload) uploads.set(copy, mine);
        conflicts++;
      }
    }
    // Downloads are done: remember them before uploading, so a retry is clean.
    this.saveState({ files: base, ignored });

    if (uploads.size > 0) {
      const entries = [];
      for (const [p, bytes] of uploads) {
        if (bytes === null) {
          if (remote.files.has(p)) entries.push({ path: this.prefix + p, mode: "100644", type: "blob", sha: null });
          continue;
        }
        const blob = await this.api("POST", "/git/blobs", { content: toBase64(bytes), encoding: "base64" });
        entries.push({ path: this.prefix + p, mode: "100644", type: "blob", sha: blob.sha });
      }
      if (entries.length > 0) {
        const tree = await this.api("POST", "/git/trees", { base_tree: remote.treeSha, tree: entries });
        const commit = await this.api("POST", "/git/commits", {
          message: `notes: update from ${Platform.isMobile ? "phone" : "device"} ${stamp()}`,
          tree: tree.sha,
          parents: [remote.head],
        });
        try {
          await this.api("PATCH", `/git/refs/heads/${this.s.branch}`, { sha: commit.sha, force: false });
        } catch (e) {
          // Someone pushed in between: start again from the new state.
          if (e.status === 422 && attempt < 3) return this.sync(upload, attempt + 1);
          throw e;
        }
      }
      for (const [p, bytes] of uploads) {
        if (bytes === null) delete base[p];
        else base[p] = gitBlobSha(bytes);
      }
      this.saveState({ files: base, ignored });
    }

    const parts = [];
    if (uploads.size) parts.push(`published ${uploads.size}`);
    if (downloaded) parts.push(`got ${downloaded}`);
    if (conflicts) parts.push(`${conflicts} conflict copy`);
    if (conflicts) {
      return {
        status: `synced ${stamp().slice(11)}`,
        notice: `Notes: ${parts.join(", ")}. A note changed in two places; your version is saved as "(phone conflict …)".`,
      };
    }
    if (uploads.size) {
      return { status: `published ${stamp().slice(11)}`, notice: `Notes: ${parts.join(", ")}. The site updates in about a minute.` };
    }
    return {
      status: `synced ${stamp().slice(11)}`,
      notice: downloaded ? `Notes: ${parts.join(", ")}.` : "Notes: up to date.",
      manualOnly: !downloaded,
    };
  }
}

// ------------------------------------------------------------------- plugin

class NotesPublisher extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.lastEdit = 0;
    this.dirty = false;
    this.retryAt = 0;
    this.lastPull = 0;
    this.running = false;
    this.writing = new Set(); // paths the plugin itself is writing
    this.statusEl = this.addStatusBarItem();
    this.setStatus("starting…");

    this.addCommand({ id: "publish-now", name: "Publish notes now", callback: () => this.publish(true) });
    this.addCommand({ id: "pull", name: "Pull latest notes", callback: () => this.pull(true) });
    this.addRibbonIcon("upload-cloud", "Publish notes now", () => this.publish(true));
    this.addSettingTab(new NotesPublisherSettings(this.app, this));

    const touched = (file) => {
      if (file && this.writing.has(file.path)) return;
      this.lastEdit = Date.now();
      this.dirty = true;
    };
    for (const event of ["modify", "create", "delete", "rename"]) {
      this.registerEvent(this.app.vault.on(event, touched));
    }

    this.app.workspace.onLayoutReady(async () => {
      try {
        this.engine = await this.chooseEngine();
      } catch (e) {
        this.report(e);
        return;
      }
      this.setStatus(`ready (${this.engine.kind})`);
      if (this.engine.kind === "github" && !this.getToken()) {
        this.setStatus("needs a GitHub token");
        new Notice("Notes Publisher: add a GitHub token in Settings → Notes Publisher to sync this vault.", 10000);
      } else if (this.settings.pullOnStart) {
        await this.pull(false);
      }
      this.registerInterval(window.setInterval(() => this.tick(), CHECK_EVERY_MS));
      // Phones pause apps in the background: sync when leaving, refresh when back.
      this.registerDomEvent(document, "visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          if (this.dirty && this.settings.autoPublish) this.publish(false);
        } else if (Date.now() - this.lastPull > PULL_THROTTLE_MS) {
          this.pull(false);
        }
      });
    });
  }

  async chooseEngine() {
    const mode = this.settings.mode;
    if (mode !== "github" && !Platform.isMobile) {
      try {
        const engine = new GitEngine(this);
        await engine.init();
        return engine;
      } catch (e) {
        if (mode === "git") throw e;
      }
    }
    const engine = new GitHubEngine(this);
    await engine.init();
    return engine;
  }

  // Per-device storage (not a vault file, so never committed or synced).
  loadLocal(key) {
    if (typeof this.app.loadLocalStorage === "function") return this.app.loadLocalStorage(key);
    const raw = window.localStorage.getItem(`${this.app.vault.getName()}-${key}`);
    return raw ? JSON.parse(raw) : null;
  }

  saveLocal(key, value) {
    if (typeof this.app.saveLocalStorage === "function") return this.app.saveLocalStorage(key, value);
    const k = `${this.app.vault.getName()}-${key}`;
    if (value === null) window.localStorage.removeItem(k);
    else window.localStorage.setItem(k, JSON.stringify(value));
  }

  getToken() {
    return this.loadLocal(TOKEN_KEY) || "";
  }

  setToken(token) {
    this.saveLocal(TOKEN_KEY, token ? token.trim() : null);
  }

  // Set `updated:` (and a missing `date:`) on the given notes. Returns how many changed.
  async stampNotes(paths) {
    const vault = this.app.vault;
    let changed = 0;
    for (const p of paths) {
      if (!isNote(p)) continue;
      const file = vault.getAbstractFileByPath(p);
      if (!file) continue;
      const text = await vault.read(file);
      const next = stampNote(text, stamp().replace(" ", "T"));
      if (next === text) continue;
      this.writing.add(p);
      try {
        await vault.modify(file, next);
        changed++;
      } finally {
        setTimeout(() => this.writing.delete(p), 2000);
      }
    }
    return changed;
  }

  async tick() {
    if (!this.settings.autoPublish || this.running || !this.engine) return;
    const now = Date.now();
    if (now < this.retryAt) return;
    if (this.engine.kind === "github" && !this.dirty) return;
    if (now - this.lastEdit < this.settings.quietMinutes * 60 * 1000) return;
    await this.publish(false);
  }

  publish(manual) {
    return this.run("publishing…", (e) => e.publish(), manual);
  }

  pull(manual) {
    this.lastPull = Date.now();
    return this.run("syncing…", (e) => e.pull(), manual);
  }

  async run(busy, fn, manual) {
    if (this.running || !this.engine) return;
    this.running = true;
    const wasDirty = this.dirty;
    if (busy === "publishing…") this.dirty = false;
    try {
      this.setStatus(busy);
      const result = await fn(this.engine);
      this.retryAt = 0;
      this.setStatus(result.status);
      if (result.notice && (manual || !result.manualOnly)) new Notice(result.notice);
    } catch (e) {
      this.dirty = this.dirty || wasDirty;
      this.report(e);
    } finally {
      this.running = false;
    }
  }

  report(e) {
    this.retryAt = Date.now() + RETRY_AFTER_MS;
    this.setStatus("error, see notice");
    console.error("[notes-publisher]", e.message, e.detail || e);
    new Notice(`Notes not published: ${e.message}`, 15000);
  }

  setStatus(text) {
    this.statusEl.setText(`Notes: ${text}`);
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

class NotesPublisherSettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    const p = this.plugin;
    const s = p.settings;
    const save = async () => p.saveSettings();
    containerEl.empty();

    new Setting(containerEl)
      .setName("Publish automatically")
      .setDesc("Publish notes after you stop editing.")
      .addToggle((t) => t.setValue(s.autoPublish).onChange(async (v) => ((s.autoPublish = v), await save())));
    new Setting(containerEl)
      .setName("Quiet minutes")
      .setDesc("Minutes without edits before publishing.")
      .addSlider((sl) =>
        sl.setLimits(1, 30, 1).setValue(s.quietMinutes).setDynamicTooltip()
          .onChange(async (v) => ((s.quietMinutes = v), await save())),
      );
    new Setting(containerEl)
      .setName("Pull on start")
      .setDesc("Get the latest notes from GitHub when Obsidian opens.")
      .addToggle((t) => t.setValue(s.pullOnStart).onChange(async (v) => ((s.pullOnStart = v), await save())));
    new Setting(containerEl)
      .setName("Mode")
      .setDesc(`Auto uses git on a Mac checkout and the GitHub API elsewhere. Now: ${p.engine ? p.engine.kind : "starting"}. Reopen Obsidian after a change.`)
      .addDropdown((d) =>
        d.addOptions({ auto: "Auto", git: "git (Mac)", github: "GitHub API" }).setValue(s.mode)
          .onChange(async (v) => ((s.mode = v), await save())),
      );

    containerEl.createEl("h3", { text: "GitHub API (phone)" });
    new Setting(containerEl)
      .setName("GitHub token")
      .setDesc("Fine-grained token: only this repo, Contents: Read and write. Stored on this device only.")
      .addText((t) => {
        t.inputEl.type = "password";
        t.setPlaceholder(p.getToken() ? "saved (paste to replace)" : "github_pat_…").onChange((v) => p.setToken(v));
      });
    for (const [key, name] of [["owner", "Repo owner"], ["repo", "Repo name"], ["branch", "Branch"], ["folder", "Folder in repo"]]) {
      new Setting(containerEl).setName(name).addText((t) => t.setValue(s[key]).onChange(async (v) => ((s[key] = v.trim()), await save())));
    }
    new Setting(containerEl)
      .setName("Test connection")
      .addButton((b) =>
        b.setButtonText("Test").onClick(async () => {
          try {
            const remote = await new GitHubEngine(p).readRemote();
            new Notice(`Notes Publisher: connected. ${remote.files.size} files in ${s.folder}/ on ${s.branch}.`);
          } catch (e) {
            new Notice(`Notes Publisher: ${e.message}`, 10000);
          }
        }),
      );
  }
}

module.exports = NotesPublisher;
module.exports.default = NotesPublisher;
module.exports.stampNote = stampNote; // for tests
