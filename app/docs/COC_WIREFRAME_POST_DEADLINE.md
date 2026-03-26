# Post-deadline: Accept remaining submissions

Scenario: **After 31 January deadline**. The submission deadline has passed. Regulators continue to review and accept remaining submitted certificates. The flow is the same as pre-deadline, except the cancel submission button is hidden.

```mermaid
flowchart LR
    A[Certificate list] --> B[Certificate details]
    B --> C[Accept confirmation]
    C --> D[Details + success]
    D -.-> E[Email preview]
```

---

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 1 — Certificate list: Submitted tab (post-deadline)</div>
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
<span style="border-bottom: 2px solid #333; padding-bottom: 4px; font-weight: bold;">Submitted (58)</span> &nbsp;&nbsp;
<span style="color: #666;">Not submitted (237)</span> &nbsp;&nbsp;
<span style="color: #666;">Completed (47)</span>
</div>

<div style="font-size: 13px; margin-bottom: 8px;">58 submissions to review. &nbsp; <span style="border: 2px solid #333; padding: 2px 8px; font-weight: bold;">Export list (CSV)</span></div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 6px 8px;">Organisation</th>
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
<tr><td colspan="4" style="padding: 6px 8px; color: #888; font-size: 12px;">Sorted by submission date, oldest first</td></tr>
</table>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 2 — Certificate details (Pending, post-deadline)</div>
<div style="padding: 16px;">

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="background: #f0f0f0; padding: 8px 12px; margin: 12px 0; border-left: 4px solid #999; font-size: 13px;">
If this is a resubmission: "Previous cancellation" card shown here with reason, note, cancelled by, and date from the last cancellation.
</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Task status</td><td style="padding: 4px 0;">[Awaiting review]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Obligation status</td><td style="padding: 4px 0;">[Met] or [Not met]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Submission status</td><td style="padding: 4px 0;">[Submitted] 15 January 2027</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Type</td><td style="padding: 4px 0;">Direct producer</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Organisation ID</td><td style="padding: 4px 0;">100382</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Company number</td><td style="padding: 4px 0;">01866557 (link to Companies House)</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Approved person</td><td style="padding: 4px 0;">Avi Sklut, Director</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Email address</td><td style="padding: 4px 0;">a.sklut@hildon.co.uk</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Phone number</td><td style="padding: 4px 0;">0113 879 6386</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Declaration signed by</td><td style="padding: 4px 0;">Avi Sklut</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">DECLARATION</div>

<div style="background: #f8f8f8; border: 1px solid #bbb; padding: 8px 12px; margin: 8px 0; font-size: 13px;">
"Avi Sklut declared that Hildon Limited has <strong>met</strong> its recycling obligations for the 2026 compliance year. Signed 15 January 2027 at 14:32."
</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">MATERIAL OBLIGATIONS</div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 4px 8px;">Material</th>
<th style="padding: 4px 8px; text-align: right;">Obligation (t)</th>
<th style="padding: 4px 8px; text-align: right;">Acquired (t)</th>
<th style="padding: 4px 8px; text-align: right;">Outstanding (t)</th>
<th style="padding: 4px 8px;">Status</th>
</tr>
<tr style="border-bottom: 1px solid #ddd;">
<td style="padding: 4px 8px;">Aluminium</td>
<td style="padding: 4px 8px; text-align: right;">670</td>
<td style="padding: 4px 8px; text-align: right;">670</td>
<td style="padding: 4px 8px; text-align: right;">0</td>
<td style="padding: 4px 8px;">[Met]</td>
</tr>
<tr style="border-bottom: 1px solid #ddd;">
<td style="padding: 4px 8px;">Paper/Card</td>
<td style="padding: 4px 8px; text-align: right;">1,200</td>
<td style="padding: 4px 8px; text-align: right;">1,200</td>
<td style="padding: 4px 8px; text-align: right;">0</td>
<td style="padding: 4px 8px;">[Met]</td>
</tr>
<tr style="border-bottom: 1px solid #ddd;">
<td style="padding: 4px 8px;">Plastic</td>
<td style="padding: 4px 8px; text-align: right;">800</td>
<td style="padding: 4px 8px; text-align: right;">600</td>
<td style="padding: 4px 8px; text-align: right;">200</td>
<td style="padding: 4px 8px;">[Not met]</td>
</tr>
<tr style="border-bottom: 2px solid #333;">
<td style="padding: 4px 8px; font-weight: bold;">Totals</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,670</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,470</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">200</td>
<td style="padding: 4px 8px; font-weight: bold;">[Not met]</td>
</tr>
</table>

<div style="font-size: 12px; color: #888; margin-top: 4px;">Up to 6 materials: Aluminium, Glass, Paper/Card, Plastic, Steel, Wood</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">ACTIONS (sticky panel)</div>

<span style="border: 2px solid #333; padding: 4px 12px; font-size: 13px; font-weight: bold;">Accept certificate</span>

<div style="background: #f0f0f0; padding: 8px 12px; margin-top: 12px; font-size: 12px; color: #666;">
Post-deadline difference: Cancel submission button is hidden. Only Accept is available.
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 3 — Accept confirmation</div>
<div style="padding: 16px;">

**Are you sure you want to accept this certificate for Hildon Limited?**

<div style="margin-top: 12px;">
<span style="border: 2px solid #333; padding: 4px 12px; font-size: 13px; font-weight: bold;">Accept certificate</span>
&nbsp;&nbsp;
<span style="font-size: 13px;"><u>Cancel</u></span>
</div>

<div style="background: #f0f0f0; padding: 8px 12px; margin-top: 16px; font-size: 12px; color: #666;">
On confirm: status → Accepted, actioned by → current user, action date → today. Redirects to details with success banner.
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 4 — Certificate details (Accepted, post-deadline)</div>
<div style="padding: 16px;">

<div style="background: #f0f0f0; border: 1px solid #bbb; padding: 8px 12px; margin-bottom: 12px; font-size: 13px;">
<strong>Success:</strong> Certificate accepted <span style="color: #888; font-size: 12px;"> — shown once</span>
</div>

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Task status</td><td style="padding: 4px 0;">[Complete]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Obligation status</td><td style="padding: 4px 0;">[Met] or [Not met]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Submission status</td><td style="padding: 4px 0;">[Submitted] 15 January 2027</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Type</td><td style="padding: 4px 0;">Direct producer</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Organisation ID</td><td style="padding: 4px 0;">100382</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Company number</td><td style="padding: 4px 0;">01866557 (link to Companies House)</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Approved person</td><td style="padding: 4px 0;">Avi Sklut, Director</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Email address</td><td style="padding: 4px 0;">a.sklut@hildon.co.uk</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Phone number</td><td style="padding: 4px 0;">0113 879 6386</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Declaration signed by</td><td style="padding: 4px 0;">Avi Sklut</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Actioned by</td><td style="padding: 4px 0;">Jane Smith</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Action date</td><td style="padding: 4px 0;">5 February 2027</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">DECLARATION</div>

<div style="background: #f8f8f8; border: 1px solid #bbb; padding: 8px 12px; margin: 8px 0; font-size: 13px;">
"Avi Sklut declared that Hildon Limited has <strong>met</strong> its recycling obligations for the 2026 compliance year. Signed 15 January 2027 at 14:32."
</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">MATERIAL OBLIGATIONS</div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 4px 8px;">Material</th>
<th style="padding: 4px 8px; text-align: right;">Obligation (t)</th>
<th style="padding: 4px 8px; text-align: right;">Acquired (t)</th>
<th style="padding: 4px 8px; text-align: right;">Outstanding (t)</th>
<th style="padding: 4px 8px;">Status</th>
</tr>
<tr style="border-bottom: 1px solid #ddd;">
<td style="padding: 4px 8px;">Aluminium</td>
<td style="padding: 4px 8px; text-align: right;">670</td>
<td style="padding: 4px 8px; text-align: right;">670</td>
<td style="padding: 4px 8px; text-align: right;">0</td>
<td style="padding: 4px 8px;">[Met]</td>
</tr>
<tr style="border-bottom: 1px solid #ddd;">
<td style="padding: 4px 8px;">Paper/Card</td>
<td style="padding: 4px 8px; text-align: right;">1,200</td>
<td style="padding: 4px 8px; text-align: right;">1,200</td>
<td style="padding: 4px 8px; text-align: right;">0</td>
<td style="padding: 4px 8px;">[Met]</td>
</tr>
<tr style="border-bottom: 1px solid #ddd;">
<td style="padding: 4px 8px;">Plastic</td>
<td style="padding: 4px 8px; text-align: right;">800</td>
<td style="padding: 4px 8px; text-align: right;">600</td>
<td style="padding: 4px 8px; text-align: right;">200</td>
<td style="padding: 4px 8px;">[Not met]</td>
</tr>
<tr style="border-bottom: 2px solid #333;">
<td style="padding: 4px 8px; font-weight: bold;">Totals</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,670</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,470</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">200</td>
<td style="padding: 4px 8px; font-weight: bold;">[Not met]</td>
</tr>
</table>

<div style="font-size: 12px; color: #888; margin-top: 4px;">Up to 6 materials: Aluminium, Glass, Paper/Card, Plastic, Steel, Wood</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">ACTIONS</div>

<div style="font-size: 13px;">No action buttons — certificate is now complete.</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 5 — Certificate list: Completed tab (post-deadline)</div>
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
<span style="color: #666;">Submitted (58)</span> &nbsp;&nbsp;
<span style="color: #666;">Not submitted (237)</span> &nbsp;&nbsp;
<span style="border-bottom: 2px solid #333; padding-bottom: 4px; font-weight: bold;">Completed (47)</span>
</div>

<div style="font-size: 13px; margin-bottom: 8px;">47 submissions reviewed. &nbsp; <span style="border: 2px solid #333; padding: 2px 8px; font-weight: bold;">Export list (CSV)</span></div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 6px 8px;">Organisation</th>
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
<tr><td colspan="5" style="padding: 6px 8px; color: #888; font-size: 12px;">Sorted by submission date, most recent first</td></tr>
</table>

</div>
</div>
