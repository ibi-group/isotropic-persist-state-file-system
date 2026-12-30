import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _fs from 'fs-extra';
import _make from 'isotropic-make';
import _os from 'node:os';
import _path from 'node:path';
import _PersistStateFileSystem from '../lib/persist-state-file-system.js';
import _State from 'isotropic-state';
import _test from 'node:test';

const _collectErrors = persistState => {
        const errors = [];

        persistState.on([
            'readError',
            'writeError'
        ], event => {
            errors.push(event.data.error);
            event.prevent();
        });

        return errors;
    },
    _Settings = _make('Settings', _State, {}, {
        _state: {
            color: {
                initFunction: () => 'green'
            },
            size: {
                initFunction: () => 1
            }
        }
    });

let _folderPath;

_test.describe('PersistStateFileSystem', () => {
    _test.beforeEach(async () => {
        _folderPath = await _fs.mkdtemp(_path.join(_os.tmpdir(), 'isotropic-persist-state-'));
    });

    _test.afterEach(async () => {
        await _fs.remove(_folderPath);
    });

    _test.it('should read and write values and create a missing directory', async () => {
        const path = _path.join(_folderPath, 'some', 'where', 'garden.json'),
            persistState = _PersistStateFileSystem({
                path
            });

        _chai.expect(await persistState.read('day', 'never')).to.equal('never');
        await persistState.write('day', 'Monday');
        await persistState.write('month', 'May');
        _chai.expect(await persistState.read('day', 'never')).to.equal('Monday');
        _chai.expect(await _fs.readFile(path, 'utf8')).to.equal('{\n    "day": "Monday",\n    "month": "May"\n}\n');
        _chai.expect(await _fs.readdir(_path.dirname(path))).to.deep.equal([
            'garden.json'
        ]);
    });

    _test.it('should keep a state', async () => {
        const nextSettings = _Settings(),
            path = _path.join(_folderPath, 'garden.json'),
            settings = _Settings(),

            persistState = _PersistStateFileSystem({
                path
            });

        await persistState.keep({
            state: settings
        }).loading;
        settings.set({
            color: 'blue',
            size: 2
        });
        settings.size = 3;
        await persistState.flush();
        await _PersistStateFileSystem({
            path
        }).keep({
            state: nextSettings
        }).loading;
        _chai.expect(nextSettings.color).to.equal('blue');
        _chai.expect(nextSettings.size).to.equal(3);
    });

    _test.it('should not replace a file that it cannot parse', async () => {
        const path = _path.join(_folderPath, 'garden.json'),
            settings = _Settings(),

            persistState = _PersistStateFileSystem({
                path
            }),

            errors = _collectErrors(persistState);

        await _fs.writeFile(path, '{ "color": "blue", }');
        await persistState.keep({
            state: settings
        }).loading;
        _chai.expect(settings.color).to.equal('green');
        settings.color = 'red';
        await persistState.flush();
        _chai.expect(errors.map(({
            name
        }) => name)).to.deep.equal([
            'SyntaxError',
            'SyntaxError'
        ]);
        _chai.expect(await _fs.readFile(path, 'utf8')).to.equal('{ "color": "blue", }');
    });

    _test.it('should remove an undefined value from the file', async () => {
        const path = _path.join(_folderPath, 'garden.json'),
            persistState = _PersistStateFileSystem({
                path
            });

        await persistState.write({
            day: 'Monday',
            month: 'May'
        });
        await persistState.write('day', void null);
        _chai.expect(await _fs.readJson(path)).to.deep.equal({
            month: 'May'
        });
        _chai.expect(await persistState.read('day', 'never')).to.equal('never');
    });

    _test.it('should keep the permissions of the file', async () => {
        const path = _path.join(_folderPath, 'garden.json');

        for (const mode of [
            0o600,
            0o666
        ]) {
            await _fs.outputJson(path, {});
            await _fs.chmod(path, mode);
            await _PersistStateFileSystem({
                path
            }).write('day', mode);

            {
                const {
                    mode: writtenMode
                } = await _fs.stat(path);

                _chai.expect(writtenMode % 0o1000).to.equal(mode);
            }
        }
    });

    _test.it('should keep a symbolic link', async () => {
        const linkPath = _path.join(_folderPath, 'link.json'),
            path = _path.join(_folderPath, 'garden.json');

        await _fs.outputJson(path, {});
        await _fs.symlink(path, linkPath);
        await _PersistStateFileSystem({
            path: linkPath
        }).write('day', 'Monday');

        _chai.expect(await _fs.readlink(linkPath)).to.equal(path);
        _chai.expect(await _fs.readJson(path)).to.deep.equal({
            day: 'Monday'
        });
    });

    _test.it('should not mix up two objects with the same path', async () => {
        const path = _path.join(_folderPath, 'garden.json'),
            persistStates = [
                _PersistStateFileSystem({
                    path
                }),
                _PersistStateFileSystem({
                    path
                })
            ],

            errors = persistStates.map(_collectErrors);

        await Promise.all(persistStates.map(persistState => persistState.write('day', 'Monday')));
        _chai.expect(errors).to.deep.equal([[], []]);
        _chai.expect(await _fs.readdir(_folderPath)).to.deep.equal([
            'garden.json'
        ]);
    });

    _test.it('should publish an error when the path is not usable', async () => {
        const persistState = _PersistStateFileSystem({
                path: _path.join(_folderPath, 'garden.json', 'garden.json')
            }),

            errors = _collectErrors(persistState);

        await _fs.outputJson(_path.join(_folderPath, 'garden.json'), {});
        await persistState.write('day', 'Monday');
        _chai.expect(errors.map(({
            code
        }) => code)).to.deep.equal([
            'ENOTDIR'
        ]);
    });

    _test.it('should clean up when it cannot write', async context => {
        const persistState = _PersistStateFileSystem({
                path: _path.join(_folderPath, 'garden.json')
            }),

            errors = _collectErrors(persistState);

        context.mock.method(_fs, 'rename', () => Promise.reject(new DOMException('The disk is full')));
        await persistState.write('color', 'red');
        _chai.expect(errors.length).to.equal(1);
        _chai.expect(await _fs.readdir(_folderPath)).to.deep.equal([]);
    });
});
