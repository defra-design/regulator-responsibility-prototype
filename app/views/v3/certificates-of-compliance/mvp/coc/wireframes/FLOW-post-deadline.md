# Post-deadline: Review and enforcement

Scenario: **After 31 January deadline**. The submission deadline has passed. Regulators process remaining submissions and identify organisations for enforcement action.

There are two groups of organisations the regulator needs to handle:

1. **Late submissions** — organisations that submitted after the deadline, still need reviewing
2. **Enforcement referrals** — organisations that either never submitted, or submitted but have not met their obligations

```mermaid
flowchart LR
    A[Certificate list] --> B{Which group?}
    B -->|Late submission| C[Review + accept]
    B -->|Never submitted| D[Enforcement referral]
    B -->|Not met obligations| D
```

---

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 1 — Certificate list (post-deadline)</div>
<div style="padding: 16px;">

<div style="color: #666; font-size: 13px;">Compliance year 2026</div>

**Certificates and statements of compliance**

<div style="background: #f0f0f0; border: 1px solid #bbb; padding: 8px 12px; margin: 12px 0; font-size: 13px;">
The submission deadline of 31 January 2027 has passed.
</div>

<div style="background: #eee; padding: 8px 12px; margin: 12px 0;">
Search: [ organisation name or ID ] &nbsp; [Search]
</div>

<div style="margin: 12px 0; font-size: 13px;">
<span style="border-bottom: 2px solid #333; padding-bottom: 4px; font-weight: bold;">Awaiting review (58)</span> &nbsp;&nbsp;
<span style="color: #666;">Not submitted (237)</span> &nbsp;&nbsp;
<span style="color: #666;">Completed (47)</span>
</div>

<div style="font-size: 13px; margin-bottom: 4px; font-weight: bold;">Key changes after deadline:</div>
<div style="font-size: 13px; margin-bottom: 8px; color: #555;">
- Awaiting review count increases (late submissions moved here)<br>
- Not submitted count decreases<br>
- "Cancel submission" button no longer available on any screen<br>
- Remaining not-submitted orgs show [Late] status tag
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Awaiting review tab — late submissions</div>
<div style="padding: 16px;">

<div style="font-size: 13px; margin-bottom: 8px;">58 submissions awaiting review. &nbsp; [Export list (CSV)]</div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 6px 8px;">Organisation name</th>
<th style="padding: 6px 8px;">Type</th>
<th style="padding: 6px 8px;">Obligation</th>
<th style="padding: 6px 8px;">Submission date</th>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Hildon Limited</u><br><span style="color: #888; font-size: 12px;">100382</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">8 December 2026</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Acme Packaging Ltd</u><br><span style="color: #888; font-size: 12px;">600123</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not met · 42%]</td>
<td style="padding: 6px 8px;">29 January 2027</td>
</tr>
<tr><td colspan="4" style="padding: 6px 8px; color: #888; font-size: 12px;">Same table as pre-deadline. Accept flow is unchanged (see review and accept wireframe). Cancel submission button is no longer available.</td></tr>
</table>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Not submitted tab — organisations that never submitted</div>
<div style="padding: 16px;">

<div style="font-size: 13px; margin-bottom: 8px;">237 organisations have not yet submitted. &nbsp; [Export list (CSV)]</div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 6px 8px;">Organisation name</th>
<th style="padding: 6px 8px;">Type</th>
<th style="padding: 6px 8px;">Status</th>
<th style="padding: 6px 8px;">Obligations met</th>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Green Waste Solutions</u><br><span style="color: #888; font-size: 12px;">400291</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Late]</td>
<td style="padding: 6px 8px;">[0%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>BritPack Holdings</u><br><span style="color: #888; font-size: 12px;">400558</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Late]</td>
<td style="padding: 6px 8px;">[42%]</td>
</tr>
<tr><td colspan="4" style="padding: 6px 8px; color: #888; font-size: 12px;">All status tags now show [Late] instead of [Not submitted]</td></tr>
</table>

<div style="background: #f0f0f0; padding: 8px 12px; margin-top: 12px; border-left: 4px solid #999; font-size: 13px;">
<strong>Enforcement question:</strong> These organisations have failed to submit by the deadline. What information does the enforcement team need from this list? What is the handoff process?
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Completed tab — accepted but obligations not met</div>
<div style="padding: 16px;">

<div style="font-size: 13px; margin-bottom: 8px;">47 submissions reviewed. &nbsp; [Export list (CSV)]</div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 6px 8px;">Organisation name</th>
<th style="padding: 6px 8px;">Type</th>
<th style="padding: 6px 8px;">Obligation</th>
<th style="padding: 6px 8px;">Outcome</th>
<th style="padding: 6px 8px;">Submission date</th>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Meridian Packaging Co</u><br><span style="color: #888; font-size: 12px;">400712</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">[Accepted]</td>
<td style="padding: 6px 8px;">20 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Acme Packaging Ltd</u><br><span style="color: #888; font-size: 12px;">600123</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not met · 42%]</td>
<td style="padding: 6px 8px;">[Accepted]</td>
<td style="padding: 6px 8px;">29 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Hildon Limited</u><br><span style="color: #888; font-size: 12px;">100382</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not met · 85%]</td>
<td style="padding: 6px 8px;">[Cancelled]</td>
<td style="padding: 6px 8px;">15 January 2027</td>
</tr>
<tr><td colspan="5" style="padding: 6px 8px; color: #888; font-size: 12px;">Sorted by submission date, most recent first</td></tr>
</table>

<div style="background: #f0f0f0; padding: 8px 12px; margin-top: 12px; border-left: 4px solid #999; font-size: 13px;">
<strong>Enforcement question:</strong> Organisations accepted with "Not met" obligations may face enforcement action. Their acceptance email already warns them. What additional data or handoff does the enforcement team need?
</div>

</div>
</div>

---

## Summary: Enforcement referral groups

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Enforcement data needs — questions for stakeholders</div>
<div style="padding: 16px;">

<div style="margin-bottom: 16px; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">GROUP 1: Never submitted (Late)</div>

<div style="font-size: 13px; margin-bottom: 12px;">
<strong>Data currently available per organisation:</strong><br>
Organisation name, ID, type, company number, approved person, contact email, contact phone, obligation status, material breakdown (obligations vs acquired tonnes), registration file
</div>

<div style="font-size: 13px; margin-bottom: 12px;">
<strong>Questions:</strong><br>
- Is the CSV export sufficient for handoff, or does enforcement need a different format?<br>
- Does the enforcement team need the full material breakdown or just the summary obligation %?<br>
- Is there a formal referral process, or is exporting the list enough?<br>
- Should the tool track that an organisation has been referred to enforcement?
</div>

<div style="margin-bottom: 16px; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">GROUP 2: Submitted but obligations not met (Accepted)</div>

<div style="font-size: 13px; margin-bottom: 12px;">
<strong>Data currently available per organisation:</strong><br>
Everything in Group 1, plus: submission date, declaration text, signer details, review outcome (Accepted), actioned by, action date
</div>

<div style="font-size: 13px; margin-bottom: 12px;">
<strong>Questions:</strong><br>
- The acceptance email already warns about potential enforcement — is that the trigger, or is a separate referral needed?<br>
- Does the enforcement team need the material-level breakdown showing which specific materials are not met?<br>
- Should the completed tab have a way to filter or flag "Accepted but not met" organisations separately?<br>
- Is there a threshold (e.g. below 50% met) that triggers automatic referral?
</div>

</div>
</div>
