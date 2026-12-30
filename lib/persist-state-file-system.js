import _fs from 'fs-extra';
import _make from 'isotropic-make';
import _PersistState from 'isotropic-persist-state';

export default _make('PersistStateFileSystem', _PersistState, {
    async _findFile () {
        try {
            const path = await _fs.realpath(this._path),
                {
                    mode
                } = await _fs.stat(path);

            return {
                mode,
                path
            };
        } catch (error) {
            if (error.code === 'ENOENT') {
                return {
                    path: this._path
                };
            }

            throw error;
        }
    },
    _init (config) {
        this._path = config.path;

        return Reflect.apply(_PersistState.prototype._init, this, [
            config
        ]);
    },
    _read () {
        return this._readFile();
    },
    async _readFile () {
        try {
            return await _fs.readJson(this._path);
        } catch (error) {
            if (error.code === 'ENOENT') {
                return {};
            }

            throw error;
        }
    },
    async _write (valueByName) {
        // Replace the file that a symbolic link leads to, and not the link.
        const {
                mode,
                path
            } = await this._findFile(),
            temporaryPath = `${path}.${crypto.randomUUID()}.temporary`;

        try {
            await _fs.outputJson(temporaryPath, {
                ...await this._readFile(),
                ...valueByName
            }, {
                flush: true,
                mode,
                spaces: 4
            });

            if (mode) {
                // The umask of the process may have removed permissions that the file had.
                await _fs.chmod(temporaryPath, mode);
            }

            await _fs.rename(temporaryPath, path);
        } catch (error) {
            await _fs.remove(temporaryPath);

            throw error;
        }
    }
});
