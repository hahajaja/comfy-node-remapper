import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const SETTING_ID = "Comfy.NodeRemapper.Mappings";
let remapRules = {};

async function loadRules() {
  try {
    const settings = await api.getSettings();
    const raw = settings[SETTING_ID];
    remapRules = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
  } catch {
    remapRules = {};
  }
}

function getRemappedCategory(category) {
  if (!category) return category;
  const exact = remapRules[category];
  if (exact !== undefined) {
    return exact !== category ? exact : category;
  }
  let bestPrefix = "";
  let bestTarget = null;
  for (const [src, tgt] of Object.entries(remapRules)) {
    if (category === src) continue;
    if (category.startsWith(src + "/") && src.length > bestPrefix.length) {
      bestPrefix = src;
      bestTarget = tgt;
    }
  }
  return bestTarget ? bestTarget + category.substring(bestPrefix.length) : category;
}

function applyRemappingToDict(nodeDefDict) {
  for (const nodeData of Object.values(nodeDefDict)) {
    const remapped = getRemappedCategory(nodeData?.category);
    if (remapped !== nodeData?.category) {
      nodeData.category = remapped;
    }
  }
}

function applyRemappingToArray(nodeDefArray) {
  for (const nodeData of nodeDefArray) {
    const remapped = getRemappedCategory(nodeData?.category);
    if (remapped !== nodeData?.category) {
      nodeData.category = remapped;
    }
  }
}

async function scanAllNodes() {
  const nodeDefs = await app.getNodeDefs();
  const categories = new Set();
  for (const nodeData of Object.values(nodeDefs)) {
    if (!nodeData.category) continue;
    categories.add(nodeData.category);
  }
  const rules = {};
  for (const cat of [...categories].sort()) {
    rules[cat] = cat;
  }
  return rules;
}

function btnStyle(bg) {
  return {
    background: bg, color: "#fff", border: "none",
    padding: "8px 16px", borderRadius: "6px", cursor: "pointer",
    fontSize: "12px", fontWeight: "600",
    transition: "opacity .15s"
  };
}

function createModal() {
  const existing = document.querySelector(".nrem-overlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.className = "nrem-overlay";
  Object.assign(overlay.style, {
    position: "fixed", inset: "0", zIndex: "99999",
    background: "rgba(0,0,0,0.6)", display: "flex",
    alignItems: "center", justifyContent: "center",
    fontFamily: "monospace", fontSize: "13px"
  });

  const panel = document.createElement("div");
  Object.assign(panel.style, {
    background: "#2a2a2e", borderRadius: "12px",
    padding: "24px", width: "780px", maxWidth: "90vw",
    maxHeight: "85vh", display: "flex", flexDirection: "column",
    boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
    border: "1px solid #555", color: "#e0e0e0"
  });

  const header = document.createElement("div");
  Object.assign(header.style, {
    display: "flex", justifyContent: "space-between",
    alignItems: "center", marginBottom: "16px"
  });
  header.innerHTML = `<span style="font-size:18px;font-weight:700">Node Remapper</span>`;

  const closeBtn = document.createElement("button");
  closeBtn.textContent = "X";
  Object.assign(closeBtn.style, {
    background: "none", border: "none", color: "#aaa",
    cursor: "pointer", fontSize: "18px", padding: "4px 8px"
  });
  closeBtn.onclick = () => overlay.remove();
  header.appendChild(closeBtn);
  panel.appendChild(header);

  const infoRow = document.createElement("div");
  Object.assign(infoRow.style, {
    display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap"
  });

  const scanBtn = document.createElement("button");
  scanBtn.textContent = "Scan All Nodes";
  Object.assign(scanBtn.style, btnStyle("#4a6cf7"));

  const statusSpan = document.createElement("span");
  Object.assign(statusSpan.style, {
    alignSelf: "center", marginLeft: "8px", fontSize: "12px", color: "#888"
  });

  infoRow.appendChild(scanBtn);
  infoRow.appendChild(statusSpan);
  panel.appendChild(infoRow);

  const label = document.createElement("div");
  Object.assign(label.style, {
    display: "flex", justifyContent: "space-between",
    marginBottom: "6px", fontSize: "12px", color: "#888"
  });
  label.innerHTML = `<span>Mapping Rules (source → target, prefix inheritance)</span>`;
  panel.appendChild(label);

  const hint = document.createElement("div");
  Object.assign(hint.style, {
    fontSize: "11px", color: "#777", marginBottom: "6px", lineHeight: "1.6"
  });
  hint.innerHTML =
    `Prefix inheritance: <code>"sampling/custom_sampling": "mygroup"</code> also maps ` +
    `<code>sampling/custom_sampling/guiders</code> → <code>mygroup/guiders</code>`;
  panel.appendChild(hint);

  const textarea = document.createElement("textarea");
  Object.assign(textarea.style, {
    width: "100%", minHeight: "300px", flex: "1",
    background: "#1a1a1e", color: "#d4d4d4", border: "1px solid #444",
    borderRadius: "6px", padding: "12px", fontFamily: "monospace",
    fontSize: "12px", resize: "vertical", outline: "none",
    lineHeight: "1.5", tabSize: 2
  });
  textarea.spellcheck = false;
  panel.appendChild(textarea);

  const btnRow = document.createElement("div");
  Object.assign(btnRow.style, {
    display: "flex", justifyContent: "space-between",
    gap: "8px", marginTop: "12px"
  });

  const leftBtnGroup = document.createElement("div");
  Object.assign(leftBtnGroup.style, { display: "flex", gap: "8px" });

  const exportBtn = document.createElement("button");
  exportBtn.textContent = "Export JSON";
  Object.assign(exportBtn.style, btnStyle("#2d8a4e"));

  const importBtn = document.createElement("button");
  importBtn.textContent = "Import JSON";
  Object.assign(importBtn.style, btnStyle("#8a6d3b"));

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = ".json";
  fileInput.style.display = "none";

  leftBtnGroup.appendChild(exportBtn);
  leftBtnGroup.appendChild(importBtn);
  leftBtnGroup.appendChild(fileInput);

  const rightBtnGroup = document.createElement("div");
  Object.assign(rightBtnGroup.style, { display: "flex", gap: "8px" });

  const cancelBtn = document.createElement("button");
  cancelBtn.textContent = "Cancel";
  Object.assign(cancelBtn.style, { ...btnStyle("#555"), background: "#555" });

  const saveBtn = document.createElement("button");
  saveBtn.textContent = "Save & Reload";
  Object.assign(saveBtn.style, btnStyle("#e74c3c"));

  rightBtnGroup.appendChild(cancelBtn);
  rightBtnGroup.appendChild(saveBtn);
  btnRow.appendChild(leftBtnGroup);
  btnRow.appendChild(rightBtnGroup);
  panel.appendChild(btnRow);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);

  async function doScan() {
    statusSpan.textContent = "Scanning...";
    try {
      const newRules = await scanAllNodes();
      let existing = {};
      try { existing = JSON.parse(textarea.value) || {}; } catch {}
      const merged = {};
      for (const key of Object.keys(newRules).sort()) {
        merged[key] = existing[key] !== undefined ? existing[key] : newRules[key];
      }
      for (const key of Object.keys(existing).sort()) {
        if (!(key in newRules)) merged[key] = existing[key];
      }
      textarea.value = JSON.stringify(merged, null, 2);
      const added = Object.keys(newRules).filter(k => !(k in existing)).length;
      statusSpan.textContent = `Scan complete: ${Object.keys(newRules).length} categories, ${added} new`;
    } catch (e) {
      statusSpan.textContent = "Failed: " + e.message;
    }
  }

  async function loadCurrentRules() {
    try {
      const settings = await api.getSettings();
      const raw = settings[SETTING_ID];
      const rules = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
      textarea.value = JSON.stringify(rules, null, 2);
      statusSpan.textContent = `Loaded ${Object.keys(rules).length} rules`;
    } catch {
      textarea.value = "{}";
      statusSpan.textContent = "No rules loaded";
    }
  }

  scanBtn.onclick = doScan;
  cancelBtn.onclick = () => overlay.remove();

  exportBtn.onclick = () => {
    const blob = new Blob([textarea.value], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "node-remapper-mappings.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  importBtn.onclick = () => fileInput.click();

  fileInput.onchange = () => {
    const file = fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (typeof parsed !== "object" || Array.isArray(parsed)) throw Error();
        textarea.value = JSON.stringify(parsed, null, 2);
        statusSpan.textContent = `Imported ${Object.keys(parsed).length} rules`;
      } catch {
        statusSpan.textContent = "Import failed: invalid JSON";
      }
    };
    reader.readAsText(file);
    fileInput.value = "";
  };

  saveBtn.onclick = async () => {
    saveBtn.textContent = "Saving...";
    saveBtn.disabled = true;
    try {
      const rules = JSON.parse(textarea.value);
      if (typeof rules !== "object" || Array.isArray(rules)) {
        throw new Error("Root must be a JSON object");
      }
      await api.storeSetting(SETTING_ID, JSON.stringify(rules));
      remapRules = rules;
      overlay.remove();
      window.location.reload();
    } catch (e) {
      statusSpan.textContent = "Save failed: " + e.message;
      saveBtn.textContent = "Save & Reload";
      saveBtn.disabled = false;
    }
  };

  loadCurrentRules();
}

function injectSettingsButton() {
  const btnId = "nrem-dialog-btn";

  function tryInject() {
    if (document.getElementById(btnId)) return true;
    const input = document.getElementById(SETTING_ID);
    if (!input) return false;

    input.style.display = "none";

    const field = input.closest('[class*="p-field"]') || input.closest(".flex, [style*='flex']") || input.parentElement;
    if (!field || field.querySelector("#" + btnId)) return false;

    const btn = document.createElement("button");
    btn.id = btnId;
    btn.textContent = "Edit";
    Object.assign(btn.style, {
      background: "#4a6cf7", color: "#fff", border: "none",
      borderRadius: "6px", padding: "8px 16px", cursor: "pointer",
      fontSize: "12px", fontWeight: "600", whiteSpace: "nowrap"
    });
    btn.onclick = createModal;
    field.appendChild(btn);
    return true;
  }

  const observer = new MutationObserver(() => tryInject());
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(tryInject, 1000);
  setTimeout(tryInject, 3000);
}

app.registerExtension({
  name: "Comfy.NodeRemapper",

  settings: [
    {
      id: SETTING_ID,
      name: "Node Remapper",
      type: "text",
      defaultValue: "{}",
      category: ["Node Remapper"],
      tooltip: ""
    }
  ],

  async init() {
    await loadRules();
  },

  async setup() {
    injectSettingsButton();
  },

  addCustomNodeDefs(nodeDefs) {
    applyRemappingToDict(nodeDefs);
  },

  beforeRegisterVueAppNodeDefs(nodeDefs) {
    applyRemappingToArray(nodeDefs);
  }
});
