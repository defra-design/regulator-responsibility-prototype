# Changelog Modal Component - Usage Guide

## Overview
The changelog modal component is a reusable way to document page changes for developer handover. It displays a modal dialog with a list of changes made to a page.

## Usage in Templates

Simply add the modal component directly in your Nunjucks template:

```njk
{% extends "layouts/" + version + ".html" %}

{% block content %}
  {# Your page content here #}
  
  {# Add the modal anywhere in your content block #}
  {{ changelogModal({
    title: "Page changes",
    content: "<li>Added new filter functionality</li><li>Updated submission table layout</li><li>Fixed pagination bug</li>"
  }) }}
{% endblock %}
```

## Options

The macro accepts the following options:

- `title` (optional): The modal title. Defaults to "Page changes"
- `content` (required): HTML content with `<li>` elements that will be wrapped in a `<ul>`
- `id` (optional): Custom ID for the modal. Defaults to "changelog-modal"
- `buttonText` (optional): Text for the trigger button. Defaults to "View page changes"
- `showTrigger` (optional): Whether to show the trigger button. Defaults to `true`. Set to `false` if you want to trigger the modal programmatically

## Examples

### Basic Usage
```njk
{{ changelogModal({
  content: "<li>Change 1</li><li>Change 2</li><li>Change 3</li>"
}) }}
```

### With Custom Title and Button Text
```njk
{{ changelogModal({
  title: "Release 17 Changes",
  content: "<li>Implemented new filtering system</li><li>Added pagination to submission list</li>",
  buttonText: "View changes"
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

## Accessibility

The modal component includes:
- ARIA attributes for screen readers
- Keyboard navigation (Escape to close)
- Focus management
- Click outside to close

