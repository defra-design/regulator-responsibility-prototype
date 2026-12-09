---
# Words in the chrome round every v4 page: the service name and the prototype
# tag in the green band (layouts/v4.njk), the account menu in the Defra
# bar (app/lib/navigation.js), and the Defra footer (layouts/main.njk).
# layouts/main.njk shows them. v3 keeps its own words in those files.
# No template sits beside this file, as the words come from a layout outside
# v4/ and from JS, so it is named after what it holds.
# Text in curly brackets marks where data goes. Do not change it:
#   {version}  the prototype version, such as v4
section: Service name, prototype tag, account menu and footer
serviceName: "pEPR: Regulators' Service"
# Prototype only: the tag in place of a phase banner
prototypeTag: "Prototype: &nbsp{version}"
accountNavigation:
  # Read out by screen readers only, before the signed-in person's name
  signedInAs: "Signed in as "
  signOut: Sign out
# The Defra footer at the bottom of every v4 page
footer:
  email: eprcustomerservice@defra.gov.uk
  telephone: 0300 060 0002
  hours: Monday to Friday, 8am to 6pm
  links:
    accessibility: Accessibility statement
    cookies: Cookies
    privacy: Privacy
    # Prototype only: empties the prototype's session
    clearData: Clear session data
---
