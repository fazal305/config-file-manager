const configInput = document.getElementById("configInput");
const configTypeSelect = document.getElementById("configType");
const fileInput = document.getElementById("fileInput");
const parseBtn = document.getElementById("parseBtn");
const validateBtn = document.getElementById("validateBtn");
const sampleJsonBtn = document.getElementById("sampleJsonBtn");
const sampleXmlBtn = document.getElementById("sampleXmlBtn");
const updatePreviewBtn = document.getElementById("updatePreviewBtn");
const clearBtn = document.getElementById("clearBtn");
const statusMessage = document.getElementById("statusMessage");
const statType = document.getElementById("statType");
const statFields = document.getElementById("statFields");
const statGroups = document.getElementById("statGroups");
const statSize = document.getElementById("statSize");
const statValidation = document.getElementById("statValidation");
const fieldSearch = document.getElementById("fieldSearch");
const formEditor = document.getElementById("formEditor");
const updatedPreview = document.getElementById("updatedPreview");
const copyBtn = document.getElementById("copyBtn");
const downloadJsonBtn = document.getElementById("downloadJsonBtn");
const downloadXmlBtn = document.getElementById("downloadXmlBtn");

let rawConfigText = "";
let configType = "auto";
let parsedConfig = null;
let editableFields = [];
let updatedConfigText = "";
let validationErrors = [];

/**
 * Detects whether text appears to be JSON, XML, or unknown config data.
 */
function detectConfigType(text) {
    const trimmed = text.trim();

    if (!trimmed) {
        return "unknown";
    }

    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        return "json";
    }

    if (trimmed.startsWith("<")) {
        return "xml";
    }

    return "unknown";
}

/**
 * Parses config text using the preferred type or auto-detection.
 */
function parseConfig(text, preferredType) {
    const type = preferredType === "auto" ? detectConfigType(text) : preferredType;

    try {
        if (type === "json") {
            return {
                valid: true,
                type: "json",
                data: parseJsonConfig(text)
            };
        }

        if (type === "xml") {
            return {
                valid: true,
                type: "xml",
                data: parseXmlConfig(text)
            };
        }

        return {
            valid: false,
            error: "Config type could not be detected. Choose JSON or XML manually."
        };
    } catch (error) {
        return {
            valid: false,
            error: error.message
        };
    }
}

/**
 * Parses and validates JSON config text.
 */
function parseJsonConfig(text) {
    return JSON.parse(text);
}

/**
 * Parses and validates XML config text.
 */
function parseXmlConfig(text) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(text, "application/xml");
    const parserError = xmlDoc.querySelector("parsererror");

    if (parserError) {
        throw new Error(parserError.textContent.trim() || "Invalid XML config.");
    }

    return xmlDoc;
}

/**
 * Recursively flattens JSON values into editable field descriptors.
 */
function flattenJsonConfig(value, path) {
    let fields = [];

    if (Array.isArray(value)) {
        value.forEach((item, index) => {
            const nextPath = path.concat(index);
            fields = fields.concat(flattenJsonConfig(item, nextPath));
        });

        return fields;
    }

    if (value !== null && typeof value === "object") {
        Object.keys(value).forEach((key) => {
            const nextPath = path.concat(key);
            fields = fields.concat(flattenJsonConfig(value[key], nextPath));
        });

        return fields;
    }

    fields.push({
        id: `field-${editableFields.length + fields.length}-${path.join("-")}`,
        path,
        label: String(path[path.length - 1] || "root"),
        value,
        originalType: value === null ? "null" : typeof value,
        type: value === null ? "null" : typeof value,
        kind: "json-value"
    });

    return fields;
}

/**
 * Traverses XML nodes and extracts attributes and editable text values.
 */
function flattenXmlConfig(xmlNode, path) {
    let fields = [];

    if (xmlNode.nodeType !== Node.ELEMENT_NODE) {
        return fields;
    }

    Array.from(xmlNode.attributes || []).forEach((attribute) => {
        const attributePath = path.concat(`@${attribute.name}`);

        fields.push({
            id: `field-${editableFields.length + fields.length}-${attributePath.join("-")}`,
            path: attributePath,
            label: `${xmlNode.nodeName} @${attribute.name}`,
            value: attribute.value,
            originalType: "string",
            type: "string",
            kind: "xml-attribute"
        });
    });

    const elementChildren = Array.from(xmlNode.children);

    if (elementChildren.length === 0) {
        const textValue = xmlNode.textContent.trim();

        fields.push({
            id: `field-${editableFields.length + fields.length}-${path.join("-")}`,
            path,
            label: xmlNode.nodeName,
            value: textValue,
            originalType: inferPrimitiveType(textValue),
            type: inferPrimitiveType(textValue),
            kind: "xml-text"
        });
    }

    elementChildren.forEach((child, index) => {
        const sameNameIndex = Array.from(xmlNode.children)
            .slice(0, index + 1)
            .filter((item) => item.nodeName === child.nodeName).length - 1;
        const segment = `${child.nodeName}[${sameNameIndex}]`;

        fields = fields.concat(flattenXmlConfig(child, path.concat(segment)));
    });

    return fields;
}

/**
 * Builds editable fields for parsed JSON or XML config data.
 */
function buildEditableFields(data, type) {
    if (type === "json") {
        editableFields = flattenJsonConfig(data, []);
    }

    if (type === "xml") {
        editableFields = flattenXmlConfig(data.documentElement, [data.documentElement.nodeName]);
    }

    editableFields = editableFields.map((field, index) => ({
        ...field,
        id: `field-${index}`
    }));

    return editableFields;
}

/**
 * Renders all editable form fields into the editor panel.
 */
function renderFormEditor(fields) {
    formEditor.textContent = "";

    fields.forEach((field) => {
        formEditor.appendChild(createFieldControl(field));
    });
}

/**
 * Creates a single editable form control for a flattened field.
 */
function createFieldControl(field) {
    const card = document.createElement("article");
    const meta = document.createElement("div");
    const textWrap = document.createElement("div");
    const label = document.createElement("p");
    const path = document.createElement("p");
    const badge = document.createElement("span");
    const control = buildInputControl(field);

    card.className = "field-card";
    meta.className = "field-meta";
    label.className = "field-label";
    path.className = "field-path";
    badge.className = "type-badge";

    label.textContent = field.label;
    path.textContent = field.path.join(" > ");
    badge.textContent = `${field.kind} / ${field.type}`;

    textWrap.appendChild(label);
    textWrap.appendChild(path);
    meta.appendChild(textWrap);
    meta.appendChild(badge);
    card.appendChild(meta);
    card.appendChild(control);

    return card;
}

/**
 * Builds the correct input element for the field data type.
 */
function buildInputControl(field) {
    if (field.type === "boolean") {
        const wrapper = document.createElement("label");
        const checkbox = document.createElement("input");
        const text = document.createElement("span");

        wrapper.className = "checkbox-row";
        checkbox.type = "checkbox";
        checkbox.checked = field.value === true || field.value === "true";
        checkbox.addEventListener("change", () => updateFieldValue(field.id, checkbox.checked));
        text.textContent = "Enabled";

        wrapper.appendChild(checkbox);
        wrapper.appendChild(text);

        return wrapper;
    }

    if (field.type === "number") {
        const input = document.createElement("input");

        input.className = "form-control";
        input.type = "number";
        input.value = field.value;
        input.addEventListener("input", () => updateFieldValue(field.id, input.value));

        return input;
    }

    if (field.type === "null") {
        const select = document.createElement("select");

        select.className = "form-select";
        ["null", "string"].forEach((optionValue) => {
            const option = document.createElement("option");
            option.value = optionValue;
            option.textContent = optionValue === "null" ? "Keep null" : "Convert to empty string";
            select.appendChild(option);
        });
        select.addEventListener("change", () => updateFieldValue(field.id, select.value === "null" ? null : ""));

        return select;
    }

    if (String(field.value).length > 80) {
        const textarea = document.createElement("textarea");

        textarea.className = "form-control";
        textarea.value = field.value;
        textarea.addEventListener("input", () => updateFieldValue(field.id, textarea.value));

        return textarea;
    }

    const input = document.createElement("input");

    input.className = "form-control";
    input.type = "text";
    input.value = field.value;
    input.addEventListener("input", () => updateFieldValue(field.id, input.value));

    return input;
}

/**
 * Updates editable field state while preserving value type when possible.
 */
function updateFieldValue(fieldId, newValue) {
    editableFields = editableFields.map((field) => {
        if (field.id !== fieldId) {
            return field;
        }

        let value = newValue;
        let type = field.type;

        if (field.originalType === "number") {
            value = Number(newValue);
            type = "number";
        }

        if (field.originalType === "boolean") {
            value = Boolean(newValue);
            type = "boolean";
        }

        if (newValue === null) {
            value = null;
            type = "null";
        }

        if (field.originalType === "string") {
            type = "string";
        }

        return {
            ...field,
            value,
            type
        };
    });
}

/**
 * Applies edited JSON field values into a cloned JSON object.
 */
function applyJsonFieldUpdates(originalData, fields) {
    const clone = JSON.parse(JSON.stringify(originalData));

    fields.forEach((field) => {
        let cursor = clone;

        field.path.forEach((segment, index) => {
            if (index === field.path.length - 1) {
                cursor[segment] = field.value;
            } else {
                cursor = cursor[segment];
            }
        });
    });

    return clone;
}

/**
 * Applies edited XML field values into a cloned XML document.
 */
function applyXmlFieldUpdates(xmlDoc, fields) {
    const serialized = new XMLSerializer().serializeToString(xmlDoc);
    const clone = parseXmlConfig(serialized);

    fields.forEach((field) => {
        const target = findXmlTarget(clone, field.path);

        if (!target) {
            return;
        }

        if (field.kind === "xml-attribute") {
            const attributeName = field.path[field.path.length - 1].replace("@", "");
            target.setAttribute(attributeName, String(field.value));
        }

        if (field.kind === "xml-text") {
            target.textContent = String(field.value);
        }
    });

    return clone;
}

/**
 * Finds an XML element by the stored field path.
 */
function findXmlTarget(xmlDoc, path) {
    let current = xmlDoc.documentElement;
    const segments = path.slice(1).filter((segment) => !segment.startsWith("@"));

    segments.forEach((segment) => {
        if (!current) {
            return;
        }

        const match = segment.match(/^(.+)\[(\d+)\]$/);
        const name = match ? match[1] : segment;
        const index = match ? Number(match[2]) : 0;
        const matches = Array.from(current.children).filter((child) => child.nodeName === name);

        current = matches[index] || null;
    });

    return current;
}

/**
 * Serializes JSON or XML config data into downloadable text.
 */
function serializeConfig(data, type) {
    if (type === "json") {
        return JSON.stringify(data, null, 2);
    }

    if (type === "xml") {
        return new XMLSerializer().serializeToString(data);
    }

    return "";
}

/**
 * Renders updated config preview safely.
 */
function renderPreview(text) {
    updatedPreview.textContent = text || "Updated config output will appear here.";
}

/**
 * Renders config stats into the stat pills.
 */
function renderStats(fields, type, text, isValid) {
    const nestedGroups = countNestedGroups(fields);

    statType.textContent = type ? type.toUpperCase() : "Unknown";
    statFields.textContent = String(fields.length);
    statGroups.textContent = String(nestedGroups);
    statSize.textContent = formatBytes(new Blob([text || ""]).size);
    statValidation.textContent = isValid ? "Valid" : "Invalid";
}

/**
 * Validates current raw and updated config text.
 */
function validateCurrentConfig() {
    const sourceText = updatedConfigText || configInput.value.trim();
    const selectedType = configTypeSelect.value;
    const result = parseConfig(sourceText, selectedType);

    validationErrors = [];

    if (!sourceText) {
        validationErrors.push("Add or import a config before validating.");
    }

    if (!result.valid) {
        validationErrors.push(result.error);
    }

    if (validationErrors.length > 0) {
        renderStats(editableFields, configType, sourceText, false);
        showStatus(validationErrors.join(" "), "error");
        return false;
    }

    renderStats(editableFields, result.type, sourceText, true);
    showStatus(`${result.type.toUpperCase()} config is valid.`, "success");

    return true;
}

/**
 * Filters editable fields by label, path, value, type, or kind.
 */
function filterFields(term) {
    const normalized = term.trim().toLowerCase();

    if (!normalized) {
        renderFormEditor(editableFields);
        return;
    }

    const filtered = editableFields.filter((field) => {
        const haystack = [
            field.label,
            field.path.join(" "),
            String(field.value),
            field.type,
            field.kind
        ].join(" ").toLowerCase();

        return haystack.includes(normalized);
    });

    renderFormEditor(filtered);
}

/**
 * Handles parsing, field generation, stats, preview, and status updates.
 */
function handleParseConfig() {
    setLoading(true);

    rawConfigText = configInput.value.trim();
    configType = configTypeSelect.value;

    if (!rawConfigText) {
        parsedConfig = null;
        editableFields = [];
        updatedConfigText = "";
        renderFormEditor([]);
        renderPreview("");
        renderStats([], "", "", false);
        showStatus("Paste or import a JSON/XML config before parsing.", "error");
        setLoading(false);
        return;
    }

    const result = parseConfig(rawConfigText, configType);

    if (!result.valid) {
        parsedConfig = null;
        editableFields = [];
        updatedConfigText = "";
        renderFormEditor([]);
        renderPreview("");
        renderStats([], detectConfigType(rawConfigText), rawConfigText, false);
        showStatus(result.error, "error");
        setLoading(false);
        return;
    }

    parsedConfig = result.data;
    configType = result.type;
    editableFields = buildEditableFields(parsedConfig, configType);
    updatedConfigText = serializeConfig(parsedConfig, configType);

    configTypeSelect.value = configType;
    fieldSearch.value = "";

    renderFormEditor(editableFields);
    renderPreview(updatedConfigText);
    renderStats(editableFields, configType, updatedConfigText, true);
    showStatus(`${configType.toUpperCase()} config parsed with ${editableFields.length} editable fields.`, "success");
    setLoading(false);
}

/**
 * Handles JSON/XML file import with FileReader.
 */
function handleFileImport(event) {
    const file = event.target.files[0];

    if (!file) {
        return;
    }

    const reader = new FileReader();

    reader.addEventListener("load", () => {
        configInput.value = String(reader.result || "");
        handleParseConfig();
    });

    reader.addEventListener("error", () => {
        showStatus("The selected file could not be read.", "error");
    });

    reader.readAsText(file);
}

/**
 * Loads a realistic sample JSON app config.
 */
function loadSampleJson() {
    configInput.value = JSON.stringify({
        app: {
            name: "NightCity Dashboard",
            version: "1.0.0",
            environment: "development"
        },
        api: {
            baseUrl: "https://api.example.com",
            timeout: 5000,
            retryAttempts: 3
        },
        features: {
            enableAuth: true,
            enableLogging: true,
            enableBetaTools: false
        },
        theme: {
            mode: "dark",
            accent: "cyan"
        },
        limits: {
            maxUploadMb: 10,
            itemsPerPage: 25
        }
    }, null, 2);

    configTypeSelect.value = "json";
    handleParseConfig();
}

/**
 * Loads a realistic sample XML app config.
 */
function loadSampleXml() {
    configInput.value = `<?xml version="1.0" encoding="UTF-8"?>
<config>
  <app name="NightCity Dashboard" version="1.0.0">
    <environment>development</environment>
  </app>
  <api>
    <baseUrl>https://api.example.com</baseUrl>
    <timeout>5000</timeout>
    <retryAttempts>3</retryAttempts>
  </api>
  <features>
    <enableAuth>true</enableAuth>
    <enableLogging>true</enableLogging>
    <enableBetaTools>false</enableBetaTools>
  </features>
  <theme>
    <mode>dark</mode>
    <accent>cyan</accent>
  </theme>
  <limits>
    <maxUploadMb>10</maxUploadMb>
    <itemsPerPage>25</itemsPerPage>
  </limits>
</config>`;

    configTypeSelect.value = "xml";
    handleParseConfig();
}

/**
 * Copies the updated config preview to the clipboard.
 */
function copyUpdatedConfig() {
    if (!updatedConfigText) {
        showStatus("Parse or update a config before copying.", "error");
        return;
    }

    navigator.clipboard.writeText(updatedConfigText)
        .then(() => showStatus("Updated config copied to clipboard.", "success"))
        .catch(() => showStatus("Clipboard access failed. Copy manually from the preview.", "error"));
}

/**
 * Downloads the updated config as JSON or XML.
 */
function downloadConfig(extension) {
    if (!updatedConfigText) {
        showStatus("Parse or update a config before downloading.", "error");
        return;
    }

    const blob = new Blob([updatedConfigText], { type: extension === "json" ? "application/json" : "application/xml" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `updated-config.${extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    showStatus(`updated-config.${extension} downloaded.`, "success");
}

/**
 * Resets app state, controls, stats, editor, preview, and status.
 */
function handleClear() {
    rawConfigText = "";
    configType = "auto";
    parsedConfig = null;
    editableFields = [];
    updatedConfigText = "";
    validationErrors = [];

    configInput.value = "";
    configTypeSelect.value = "auto";
    fileInput.value = "";
    fieldSearch.value = "";

    renderFormEditor([]);
    renderPreview("");
    renderStats([], "", "", false);
    showStatus("Waiting for a JSON or XML config.", "info");
}

/**
 * Converts a byte count into a readable file size label.
 */
function formatBytes(bytes) {
    if (bytes === 0) {
        return "0 B";
    }

    const units = ["B", "KB", "MB", "GB"];
    const index = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, index);

    return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

/**
 * Safely escapes HTML special characters.
 */
function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (character) => {
        const map = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            "\"": "&quot;",
            "'": "&#039;"
        };

        return map[character];
    });
}

/**
 * Shows a typed status message.
 */
function showStatus(message, type) {
    statusMessage.className = `status-box ${type}`;
    statusMessage.textContent = message;
}

/**
 * Disables or enables the parse button while work is running.
 */
function setLoading(isLoading) {
    parseBtn.disabled = isLoading;
    parseBtn.textContent = isLoading ? "Parsing..." : "Parse Config";
}

/**
 * Applies current form edits and refreshes the serialized preview.
 */
function updatePreviewFromFields() {
    if (!parsedConfig || !configType) {
        showStatus("Parse a config before updating the preview.", "error");
        return;
    }

    const updatedData = configType === "json"
        ? applyJsonFieldUpdates(parsedConfig, editableFields)
        : applyXmlFieldUpdates(parsedConfig, editableFields);

    updatedConfigText = serializeConfig(updatedData, configType);
    renderPreview(updatedConfigText);
    renderStats(editableFields, configType, updatedConfigText, true);
    showStatus("Updated preview refreshed from form values.", "success");
}

/**
 * Counts unique nested parent paths from editable fields.
 */
function countNestedGroups(fields) {
    const groups = new Set();

    fields.forEach((field) => {
        if (field.path.length > 1) {
            groups.add(field.path.slice(0, -1).join("."));
        }
    });

    return groups.size;
}

/**
 * Infers a primitive type from XML text content.
 */
function inferPrimitiveType(value) {
    if (value === "true" || value === "false") {
        return "boolean";
    }

    if (value !== "" && !Number.isNaN(Number(value))) {
        return "number";
    }

    return "string";
}

parseBtn.addEventListener("click", handleParseConfig);
validateBtn.addEventListener("click", validateCurrentConfig);
sampleJsonBtn.addEventListener("click", loadSampleJson);
sampleXmlBtn.addEventListener("click", loadSampleXml);
updatePreviewBtn.addEventListener("click", updatePreviewFromFields);
clearBtn.addEventListener("click", handleClear);
fileInput.addEventListener("change", handleFileImport);
fieldSearch.addEventListener("input", () => filterFields(fieldSearch.value));
copyBtn.addEventListener("click", copyUpdatedConfig);
downloadJsonBtn.addEventListener("click", () => downloadConfig("json"));
downloadXmlBtn.addEventListener("click", () => downloadConfig("xml"));

renderStats([], "", "", false);