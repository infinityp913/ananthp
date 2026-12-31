/**
 * @jest-environment node
 */
jest.mock('obsidian', () => ({ Plugin: class {}, PluginSettingTab: class {} }), { virtual: true });

const { stampNote } = require('../../notes/.obsidian/plugins/notes-publisher/main.js');

const NOW = '2026-12-31T11:06';

describe('stampNote', () => {
  it('adds date and updated to a note without frontmatter', () => {
    expect(stampNote('Body', NOW)).toBe('---\ndate: 2026-12-31\nupdated: 2026-12-31T11:06\n---\n\nBody');
  });
  it('keeps the original date and the rest of the note', () => {
    expect(stampNote('---\ntitle: A\ndate: 2026-01-01\n---\nupdated: in the body', NOW)).toBe(
      '---\ntitle: A\ndate: 2026-01-01\nupdated: 2026-12-31T11:06\n---\nupdated: in the body',
    );
  });
  it('replaces an earlier updated value, keeping CRLF line endings', () => {
    expect(stampNote('---\r\nupdated: 2026-02-02\r\ndate: 2026-01-01\r\n---\r\nx', NOW)).toBe(
      '---\r\nupdated: 2026-12-31T11:06\r\ndate: 2026-01-01\r\n---\r\nx',
    );
  });
});
