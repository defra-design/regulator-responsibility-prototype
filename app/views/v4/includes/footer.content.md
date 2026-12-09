---
# Words in the GOV.UK footer of a v4 page (footer.njk). layouts/v4.njk shows
# it only on a page without the Defra chrome (app/lib/branding.js). Today
# every v4 page on that layout has the Defra chrome, so its own footer shows
# instead.
# Text in curly brackets marks where data goes. Do not change it:
#   {link}  the link, whose words are in the key after it
section: Get help, support links and licence
getHelp: Get help
email: "Email: {link}"
emailLink: eprcustomerservice@defra.gov.uk
telephone: "Telephone: 0300 060 0002"
hours: Monday to Friday, 8am to 6pm
# Read out by screen readers only, before the links
supportLinks: Support links
# The links between What's changed and Clear session data
links:
  cookies: Cookies
  privacy: Privacy
  accessibility: Accessibility statement
# The line break and spaces before {link} keep the page's HTML as it was
licence: "All content is available under the\n            {link}, except where otherwise stated"
licenceLink: Open Government Licence v3.0
copyright: © Crown copyright

# ── Prototype only ──
# Prototype only: these words are for testing the prototype, not part of the
# service. The Prototype tools section shows until Advance past deadline is
# pressed.
prototypeTools:
  section: "Prototype only: Prototype tools, What's changed and Clear session data"
  heading: Prototype tools
  button: Advance past deadline
  hint: Simulates the 31 January 2027 submission deadline having passed. This cannot be undone (clear session data to reset).
  # The first and last of the support links
  changes: What's changed
  clearData: Clear session data
---
