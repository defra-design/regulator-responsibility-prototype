---
# Words on "Manage account details" (index.njk), the regulator's own team.
# The user types come from app/routes/v4/cdp-migration.js.
# Text in curly brackets marks where data goes. Do not change it:
#   {email}  the email address the invitation was sent to
#   {name}   the name of the team member removed
section: Page title, back link, heading and link
pageTitle: Manage account details – pEPR – GOV.UK
backToHome: Back to home
heading: Manage account details
addTeamMember: Add team member

banners:
  section: Banners after an invitation or a removal
  # Once, after an invitation is sent
  inviteSent:
    heading: "You sent an invitation to {email}"
    body: The organisation has been notified by email.
  # Once, after a team member is removed
  removed: "{name} has been removed."

invitations:
  section: Pending invitations table
  caption: Pending invitations
  # The table's column headings
  columns:
    email: Email address
    userType: User type
    status: Status
  # The tag in the Status column
  pending: Pending

members:
  section: Your team table
  caption: Your team
  # The table's column headings
  columns:
    name: Team members
    email: Email address
    userType: User type
    action: Action
  # The link in the Action column, followed by the member's name as hidden text
  remove: Remove
  # Instead of both tables, when no one is invited and no one is in the team
  empty: No team members have been invited yet.
---
