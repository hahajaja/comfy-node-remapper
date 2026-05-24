# Comfy Node Remapper

Remap node categories in ComfyUI's right-click menu and search box without modifying source files.

<img src="img/1779657778657.png" width="90%"></img>

## Features

- Remap any node category to a custom name/structure
- Prefix inheritance: moving a parent category automatically remaps all its children
- Scan all installed nodes to generate an initial mapping
- Export/Import mapping rules as JSON files for backup
- All rules stored server-side (persist across page reloads)

## Installation

```
cd ComfyUI/custom_nodes/
git clone https://github.com/YOUR_USERNAME/comfy-node-remapper
```

Restart ComfyUI.

## Usage

1. Open **Settings → Node Remapper** in ComfyUI
2. Click **Edit** to open the mapping editor
3. Click **Scan All Nodes** to generate initial mappings (all categories map to themselves)
4. Edit the JSON rules in the editor
5. Click **Save & Reload** to apply

### Prefix Inheritance

A rule for `"sampling/custom_sampling": "MySampling"` also affects child categories:

| Source | Target |
|---|---|
| `sampling/custom_sampling` | `MySampling` |
| `sampling/custom_sampling/guiders` | `MySampling/guiders` |
| `sampling/custom_sampling/samplers` | `MySampling/samplers` |

Exact matches take priority over prefix matches.

## How It Works

The extension intercepts node definition registration via two hooks:

- **`addCustomNodeDefs`** — applies remapping to the node definition dictionary used by LiteGraph
- **`beforeRegisterVueAppNodeDefs`** — applies remapping to the array used by ComfyUI's Vue node library

Category paths are matched using prefix comparison, so child categories inherit parent remappings.

Mapping rules are stored via ComfyUI's server-side settings API and loaded on each page init.

## License

MIT
