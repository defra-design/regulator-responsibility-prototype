# Changelog Modal Component - Usage Guide

## Overview
The changelog modal component is a reusable way to document page changes for developer handover. It displays a modal dialog with a list of changes made to a page. The "View ChangeLog" button automatically appears in the phase banner only when this macro is called on a page.

## Usage in Templates

Simply add the modal component directly in your Nunjucks template. The button will automatically appear in the phase banner:

```njk
{% extends "layouts/" + version + ".html" %}

{% block content %}
  {# Your page content here #}
  
  {# Add the modal anywhere in your content block #}
  {{ changelogModal({
    content: "<li>Added new filter functionality</li><li>Updated submission table layout</li><li>Fixed pagination bug</li>"
  }) }}
{% endblock %}
```

## Options

The macro accepts the following options:

- `content` (required): HTML content with `<li>` elements that will be wrapped in a `<ul>`
- `title` (optional): The modal title. Defaults to "ChangeLog"
- `id` (optional): Custom ID for the modal. Defaults to "changelog-modal"

## Examples

### Basic Usage
```njk
{{ changelogModal({
  content: "<li>Change 1</li><li>Change 2</li><li>Change 3</li>"
}) }}
```

### With Custom Title
```njk
{{ changelogModal({
  title: "Release 17 Changes",
  content: "<li>Implemented new filtering system</li><li>Added pagination to submission list</li>"
}) }}
```

### With Custom ID (for multiple modals on same page)
```njk
{{ changelogModal({
  title: "Page changes",
  content: "<li>Change 1</li><li>Change 2</li>",
  id: "custom-modal-id"
}) }}
```

## How It Works

- The changelog is **disabled by default** - no button appears in the phase banner
- When you call the `changelogModal` macro on a page, it:
  - Renders the modal with your custom content
  - Automatically shows the "View ChangeLog" button in the phase banner
- If you don't call the macro, no button appears and no modal is rendered

## Accessibility

The modal component includes:
- ARIA attributes for screen readers
- Keyboard navigation (Escape to close)
- Focus management
- Click outside to close

