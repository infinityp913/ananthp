/*
 * Notes Publisher: a small, self-written Obsidian plugin (no build step).
 *
 * It commits ONLY this vault's folder (notes/) and pushes it to `main`.
 * Vercel then rebuilds the site. It uses the Mac's own `git` and the GitHub
 * login git already has. It sends no data anywhere else and stores no secrets.
 *
 * - Publishes after you stop editing for a few minutes (setting).
 * - Pulls the latest notes when Obsidian opens.
 * - Skips when the repo is not on `main` or a merge/rebase is in progress.
 * - Never commits website code; uncommitted code is stashed and restored.
 * - On an error it shows a notice and tries again later.
 */
const { Plugin, Notice, PluginSettingTab, Setting } = require("obsidian");
const { execFile } = require("child_process");
const path = require("path");
const fs = require("fs");

const BRANCH = "main";
const CHECK_EVERY_MS = 30 * 1000;
const RETRY_AFTER_MS = 5 * 60 * 1000;
const DEFAULTS = { autoPublish: true, quietMinutes: 2, pullOnStart: true };

// GUI apps on macOS get a short PATH; add the usual git locations.
const ENV = {
  ...process.env,
  PATH: ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin", process.env.PATH || ""].join(":"),
  GIT_TERMINAL_PROMPT: "0", // fail instead of waiting for a password prompt
};

function git(cwd, args) {
  return new Promise((resolve, reject) => {
    execFile("git", args, { cwd, env: ENV, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const detail = (stderr || err.message).trim();
        const lines = detail.split("\n").filter((l) => /fatal|error|denied|rejected|could not/i.test(l));
        err.detail = detail; // full output goes to the developer console
        err.message = `git ${args[0]}: ${(lines[lines.length - 1] || detail.split("\n").pop()).slice(0, 160)}`;
        reject(err);
      } else resolve(stdout.trim());
    });
  });
}

class NotesPublisher extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.lastEdit = 0;
    this.retryAt = 0;
    this.running = false;
    this.statusEl = this.addStatusBarItem();
    this.setStatus("ready");

    this.addCommand({ id: "publish-now", name: "Publish notes now", callback: () => this.publish(true) });
    this.addCommand({ id: "pull", name: "Pull latest notes", callback: () => this.pull(true) });
    this.addSettingTab(new NotesPublisherSettings(this.app, this));

    const touched = () => (this.lastEdit = Date.now());
    for (const event of ["modify", "create", "delete", "rename"]) {
      this.registerEvent(this.app.vault.on(event, touched));
    }

    this.app.workspace.onLayoutReady(async () => {
      try {
        await this.resolveRepo();
      } catch (e) {
        this.report(e);
        return;
      }
      if (this.settings.pullOnStart) await this.pull(false);
      this.registerInterval(window.setInterval(() => this.tick(), CHECK_EVERY_MS));
    });
  }

  async resolveRepo() {
    const vault = this.app.vault.adapter.getBasePath();
    this.root = await git(vault, ["rev-parse", "--show-toplevel"]);
    this.folder = path.relative(this.root, vault) || ".";
  }

  async tick() {
    if (!this.settings.autoPublish || this.running || !this.root) return;
    const now = Date.now();
    if (now < this.retryAt) return;
    if (now - this.lastEdit < this.settings.quietMinutes * 60 * 1000) return;
    await this.publish(false);
  }

  // Returns a reason to skip, or null when it is safe to commit and push.
  async blocked() {
    const branch = await git(this.root, ["rev-parse", "--abbrev-ref", "HEAD"]);
    if (branch !== BRANCH) return `the repo is on '${branch}', not ${BRANCH}`;
    const gitDir = path.resolve(this.root, await git(this.root, ["rev-parse", "--git-dir"]));
    for (const marker of ["rebase-merge", "rebase-apply", "MERGE_HEAD"]) {
      if (fs.existsSync(path.join(gitDir, marker))) return "a merge or rebase is in progress";
    }
    return null;
  }

  async pull(manual) {
    if (this.running || !this.root) return;
    this.running = true;
    try {
      const reason = await this.blocked();
      if (reason) {
        if (manual) new Notice(`Notes: not pulled, ${reason}.`);
        return;
      }
      this.setStatus("pulling…");
      await this.pullRebase();
      this.setStatus("up to date");
      if (manual) new Notice("Notes: up to date.");
    } catch (e) {
      this.report(e);
    } finally {
      this.running = false;
    }
  }

  async publish(manual) {
    if (this.running || !this.root) return;
    this.running = true;
    try {
      const reason = await this.blocked();
      if (reason) {
        this.setStatus("paused");
        if (manual) new Notice(`Notes: not published, ${reason}.`);
        return;
      }
      const dirty = (await git(this.root, ["status", "--porcelain", "--", this.folder])) !== "";
      const ahead = Number(await git(this.root, ["rev-list", "--count", `origin/${BRANCH}..HEAD`]).catch(() => "0"));
      if (!dirty && ahead === 0) {
        if (manual) new Notice("Notes: nothing to publish.");
        return;
      }

      this.setStatus("publishing…");
      if (dirty) {
        await git(this.root, ["add", "-A", "--", this.folder]);
        const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
        await git(this.root, ["commit", "-m", `notes: update ${stamp}`, "--", this.folder]);
      }
      await this.pullRebase();
      await git(this.root, ["push", "origin", BRANCH]);

      this.retryAt = 0;
      this.setStatus(`published ${new Date().toTimeString().slice(0, 5)}`);
      new Notice("Notes published. The site updates in about a minute.");
    } catch (e) {
      this.report(e);
    } finally {
      this.running = false;
    }
  }

  async pullRebase() {
    try {
      await git(this.root, ["pull", "--rebase", "--autostash", "origin", BRANCH]);
    } catch (e) {
      await git(this.root, ["rebase", "--abort"]).catch(() => {});
      e.message =
        "could not pull from GitHub (a conflict, or no network). Your notes are committed locally. " +
        "To fix a conflict, run 'git pull --rebase' in the repo.";
      throw e;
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
    const s = this.plugin.settings;
    containerEl.empty();
    new Setting(containerEl)
      .setName("Publish automatically")
      .setDesc("Commit and push notes after you stop editing.")
      .addToggle((t) => t.setValue(s.autoPublish).onChange(async (v) => ((s.autoPublish = v), await this.plugin.saveSettings())));
    new Setting(containerEl)
      .setName("Quiet minutes")
      .setDesc("Minutes without edits before publishing.")
      .addSlider((sl) =>
        sl.setLimits(1, 30, 1).setValue(s.quietMinutes).setDynamicTooltip()
          .onChange(async (v) => ((s.quietMinutes = v), await this.plugin.saveSettings())),
      );
    new Setting(containerEl)
      .setName("Pull on start")
      .setDesc("Get the latest notes from GitHub when Obsidian opens.")
      .addToggle((t) => t.setValue(s.pullOnStart).onChange(async (v) => ((s.pullOnStart = v), await this.plugin.saveSettings())));
  }
}

module.exports = NotesPublisher;
module.exports.default = NotesPublisher;
