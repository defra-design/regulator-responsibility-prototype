---
# The signed-in persona's role and team, kept with the user while they use
# v4. Read by app/lib/v4/allocation-layer.js when ?persona= switches who is
# signed in. all-users, the first release's persona, is the admin user.
# app/routes/v4/certificates-of-compliance.js reads them too, for the CSoC
# journey's own personas: its team lead is the admin user, its caseworker
# the basic user, and its devolved nations personas are the last two.
# No template has these words: they go with the signed-in user.
section: Signed-in persona's role and team
personas:
  admin-user:
    roleLabel: Admin user
    teamLabel: Environment Agency
  basic-user:
    roleLabel: Basic user
    teamLabel: Environment Agency
  # The CSoC journey's devolved nations caseworker (its self-organising and
  # allocate-by-preassigned-list personas). v4 does not register their pages.
  devolved-caseworker:
    roleLabel: Caseworker
    teamLabel: Devolved nations regulator
  # The CSoC journey's devolved nations coordinator (preassigned-coordinator).
  # v4 does not register their pages.
  devolved-coordinator:
    roleLabel: Coordinator
    teamLabel: Devolved nations regulator
---
