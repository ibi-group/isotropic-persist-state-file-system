# isotropic-persist-state-file-system Changelog

## 0.1.0 - 2026-12-29

Initial release. Saves the properties of `isotropic-state` objects in a JSON file.

This is an implementation of `isotropic-persist-state` for Node.js.

### Features

- **Human-readable.** The file is indented JSON that can be edited by hand.
- **Atomic writes.** A new file is written first and then replaces the old one, so a crash can't leave a partially written file.
- **Safe with invalid files.** A file that can't be parsed is never replaced.
- **Keeps permissions and links.** The new file has the same permissions, and a symbolic link stays a link.
- The file and its directory are created when something is written for the first time.
- Ships as native ES modules. There is no CommonJS entry point.
- Recommends `node ^26.15.1` / `npm ^11.21.3`.

### Dependencies

`fs-extra`, `isotropic-make`, `isotropic-persist-state`.
