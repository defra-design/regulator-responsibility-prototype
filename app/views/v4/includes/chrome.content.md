---
# Words in the chrome round every v4 page: the service name and the prototype
# tag in the green band (layouts/v4.njk), and the account menu in the Defra
# bar (app/lib/navigation.js). layouts/main.njk shows them. v3 keeps its own
# words in those files.
# No template sits beside this file, as the words come from a layout outside
# v4/ and from JS, so it is named after what it holds.
# Text in curly brackets marks where data goes. Do not change it:
#   {version}  the prototype version, such as v4
section: Service name, prototype tag and account menu
serviceName: "pEPR: Regulators' Service"
# Prototype only: the tag in place of a phase banner
prototypeTag: "Prototype: &nbsp{version}"
accountNavigation:
  # Read out by screen readers only, before the signed-in person's name
  signedInAs: "Signed in as "
  signOut: Sign out
---
