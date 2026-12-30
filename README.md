# isotropic-persist-state-file-system

[![npm version](https://img.shields.io/npm/v/isotropic-persist-state-file-system.svg)](https://www.npmjs.com/package/isotropic-persist-state-file-system)
[![License](https://img.shields.io/npm/l/isotropic-persist-state-file-system.svg)](https://github.com/ibi-group/isotropic-persist-state-file-system/blob/main/LICENSE.md)
![](https://img.shields.io/badge/tests-passing-brightgreen.svg)
![](https://img.shields.io/badge/coverage-100%25-brightgreen.svg)

Saves the properties of [isotropic-state](https://www.npmjs.com/package/isotropic-state) objects in a JSON file. This is an implementation of [isotropic-persist-state](https://www.npmjs.com/package/isotropic-persist-state) for Node.js.

## Why Use This?

- **One Method Call**: `keep()` loads the properties of a state object and writes every change
- **Human-Readable**: The file is indented JSON that can be edited by hand
- **Atomic Writes**: A new file is written first and then replaces the old one, so a crash can't leave a partially written file
- **Safe with Invalid Files**: A file that can't be parsed is never replaced, so a typo doesn't cost you your settings
- **Keeps Permissions and Links**: The new file has the same permissions, and symbolic links stay in place

## Installation

```bash
npm install isotropic-persist-state-file-system
```

## Usage

```javascript
import _make from 'isotropic-make';
import _PersistStateFileSystem from 'isotropic-persist-state-file-system';
import _State from 'isotropic-state';

const _Settings = _make('Settings', _State, {}, {
    _state: {
        port: {
            initFunction: () => 8080
        },
        theme: {
            initFunction: () => 'light'
        }
    }
});

{
    const persistState = _PersistStateFileSystem({
            path: '/home/ann/.config/my-application/settings.json'
        }),
        settings = _Settings();

    await persistState.keep({
        state: settings
    }).loading;

    settings.theme = 'dark';

    // Wait for changes to be written before exiting
    await persistState.flush();
}
```

The file contains the properties that have changed:

```json
{
    "theme": "dark"
}
```

The file and its directory are created when something is written for the first time. It isn't an error if the file doesn't exist yet.

See [isotropic-persist-state](https://www.npmjs.com/package/isotropic-persist-state) for everything else, including how to handle errors.

## Limitations

- Use one object for each file. The file is read again before each write, so anything written earlier by something else is kept. But if two objects or two processes write at the same time, one of the changes can be lost.
- The file isn't watched. Changes made by something else are read the next time that `keep()` or `read()` is called.
- Values have to be compatible with JSON. See [Values That Aren't JSON](https://www.npmjs.com/package/isotropic-persist-state#values-that-arent-json).

## API

### PersistStateFileSystem(config)

- **migrations** (Array, optional): Converts the values of older versions of the application. See [Migrations](https://www.npmjs.com/package/isotropic-persist-state#migrations).
- **path** (String): The path of the file.

See [isotropic-persist-state](https://www.npmjs.com/package/isotropic-persist-state#api) for the methods and events.

## Contributing

Please refer to [CONTRIBUTING.md](https://github.com/ibi-group/isotropic-persist-state-file-system/blob/main/CONTRIBUTING.md) for information on how to contribute.

## Issues

Please refer to the [issue tracker](https://github.com/ibi-group/isotropic-persist-state-file-system/issues).

## License

BSD-3-Clause
