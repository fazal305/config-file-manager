# Config File Manager

A browser-based developer tool for editing JSON and XML configuration
files through a form UI, validating changes, and exporting updated files.

## Live Links

- GitHub Repository: [fazal305/config-file-manager](https://github.com/fazal305/config-file-manager)
- Live Demo: [https://fazal305.github.io/config-file-manager/](https://fazal305.github.io/config-file-manager/)

## Overview

Config File Manager helps developers, students, and testers safely modify JSON and XML configuration files without manually editing raw config text. It detects config type, generates editable form fields from nested data, validates changes, and exports updated files directly from the browser.

The tool is designed as a portfolio-ready developer utility that demonstrates serialization, DOM traversal, file import/export, parsing, validation, and practical config workflows.

## Features

- Paste JSON or XML configuration text
- Import `.json` and `.xml` files
- Auto-detect JSON or XML config type
- Manually select JSON or XML parsing mode
- Validate JSON with `JSON.parse`
- Validate XML with `DOMParser`
- Generate editable form fields from nested JSON objects and arrays
- Generate editable fields from XML element text and attributes
- Edit strings, numbers, booleans, and null values
- Search and filter generated fields
- Preview updated serialized config
- Export updated JSON files
- Export updated XML files
- Copy updated config to clipboard
- Clear/reset the full workspace
- View config stats including type, field count, nested groups, file size, and validation status
- Responsive cyberpunk developer-tool interface

## Technologies Used

- HTML5
- CSS3
- Bootstrap 5
- jQuery
- Vanilla JavaScript
- JSON.parse
- JSON.stringify
- DOMParser
- XMLSerializer
- FileReader API
- Blob API
- Clipboard API

## Learning Outcomes

- Build a framework-free browser developer tool
- Parse and validate JSON configuration files
- Parse and validate XML documents in the browser
- Traverse nested objects, arrays, XML elements, and XML attributes
- Convert structured config data into dynamic form controls
- Preserve primitive value types while editing form fields
- Serialize updated JSON and XML back into downloadable files
- Use browser APIs for file import, file download, and clipboard actions
- Design a responsive portfolio UI with Bootstrap and custom CSS

## Folder Structure

```text
config-file-manager/
  index.html
  styles.css
  script.js
  README.md
  LICENSE
  .gitignore

```

How To Run Locally
git clone https://github.com/fazal305/config-file-manager.git
cd config-file-manager
start index.html
You can also open index.html directly in any modern browser.
How To Use
Paste a JSON or XML config into the raw config textarea, import a .json/.xml file, or load one of the sample configs.
Leave Config Type set to Auto Detect, or manually choose JSON or XML.
Click Parse Config to generate editable form fields.
Edit nested values in the Generated Form Editor.
Use Search Fields to filter by path, label, value, type, or field kind.
Click Update Preview to serialize the edited config.
Click Validate Config to confirm the current output is valid.
Copy the updated config or download it as JSON or XML.
Click Clear to reset the full workspace.
Sample Config
{
"app": {
"name": "NightCity Dashboard",
"environment": "development"
},
"features": {
"enableAuth": true,
"enableBetaTools": false
}
}
<config>
<app name="NightCity Dashboard">
<environment>development</environment>
</app>
<features>
<enableAuth>true</enableAuth>
<enableBetaTools>false</enableBetaTools>
</features>
</config>
