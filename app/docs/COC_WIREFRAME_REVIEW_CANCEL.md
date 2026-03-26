# Flow: Review and cancel a submission

Scenario: **Before 31 January deadline**. A regulator cancels a submitted certificate or statement, notifying the organisation to resubmit.

```mermaid
flowchart LR
    A[Certificate list] --> B[Certificate details]
    B --> C[Cancel form]
    C --> D[Details + cancellation card]
    D -.-> E[Email preview]
    D -.-> F[Resubmission arrives]
```

---

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 1 — Certificate list (Submitted tab)</div>
<div style="padding: 16px;">

<div style="color: #666; font-size: 13px;">Compliance year 2026</div>

**Certificates and statements of compliance**

<div style="margin: 16px 0;">
<div style="font-size: 13px; font-weight: bold; margin-bottom: 4px;">Search by organisation name or ID</div>
<div style="display: inline-flex; align-items: stretch;">
<div style="border: 2px solid #333; padding: 6px 12px; min-width: 300px; background: #fff; font-size: 13px; color: #999;">Organisation name or ID</div>
<div style="background: #333; color: #fff; padding: 6px 16px; font-size: 13px; font-weight: bold; border: 2px solid #333;">Search</div>
</div>
</div>

<div style="margin: 12px 0; font-size: 13px;">
<span style="border-bottom: 2px solid #333; padding-bottom: 4px; font-weight: bold;">Submitted (35)</span> &nbsp;&nbsp;
<span style="color: #666;">Not submitted (295)</span> &nbsp;&nbsp;
<span style="color: #666;">Completed (12)</span>
</div>

<div style="font-size: 13px; margin-bottom: 8px;">35 submissions to review. &nbsp; <span style="background: #fff; color: #333; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Export list (CSV)</span></div>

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
<td style="padding: 6px 8px;">[Not met · 75%]</td>
<td style="padding: 6px 8px;">8 December 2026</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Acme Packaging Ltd</u><br><span style="color: #888; font-size: 12px;">600123</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not met · 42%]</td>
<td style="padding: 6px 8px;">12 December 2026</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Valpak Limited</u><br><span style="color: #888; font-size: 12px;">200451</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">15 December 2026</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Greener Futures Ltd</u><br><span style="color: #888; font-size: 12px;">307892</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">19 December 2026</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Ecosurety Ltd</u><br><span style="color: #888; font-size: 12px;">200587</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not met · 88%]</td>
<td style="padding: 6px 8px;">22 December 2026</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Britvic Soft Drinks</u><br><span style="color: #888; font-size: 12px;">415630</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">5 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Comply Direct Ltd</u><br><span style="color: #888; font-size: 12px;">200934</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">10 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Warburtons Ltd</u><br><span style="color: #888; font-size: 12px;">523174</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not met · 61%]</td>
<td style="padding: 6px 8px;">18 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Pennon Group plc</u><br><span style="color: #888; font-size: 12px;">682041</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">24 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Veolia Compliance</u><br><span style="color: #888; font-size: 12px;">200216</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not met · 93%]</td>
<td style="padding: 6px 8px;">29 January 2027</td>
</tr>
<tr><td colspan="4" style="padding: 6px 8px; color: #888; font-size: 12px;">Sorted by submission date, oldest first</td></tr>
</table>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 2 — Certificate details (Pending)</div>
<div style="padding: 16px;">

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Task status</td><td style="padding: 4px 0;">[Awaiting review]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Obligation status</td><td style="padding: 4px 0;">[Not met]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Submission status</td><td style="padding: 4px 0;">[Submitted] 15 January 2027</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Type</td><td style="padding: 4px 0;">Direct producer</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Organisation ID</td><td style="padding: 4px 0;">100382</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Company number</td><td style="padding: 4px 0;">01866557 (link to Companies House)</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Approved person</td><td style="padding: 4px 0;">Avi Sklut, Director</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Email address</td><td style="padding: 4px 0;">a.sklut@hildon.co.uk</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Phone number</td><td style="padding: 4px 0;">0113 879 6386</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Declaration signed by</td><td style="padding: 4px 0;">Avi Sklut</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Registration file</td><td style="padding: 4px 0;">registration_file.csv (link)</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">DECLARATION</div>

<div style="background: #f8f8f8; border: 1px solid #bbb; padding: 8px 12px; margin: 8px 0; font-size: 13px;">
"Avi Sklut declared that Hildon Limited has <strong>not met</strong> its recycling obligations for the 2026 compliance year. Signed 15 January 2027 at 14:32."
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

<span style="background: #333; color: #fff; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Accept certificate</span>
&nbsp;
<span style="background: #fff; color: #333; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Cancel submission</span>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 3 — Cancel form</div>
<div style="padding: 16px;">

**Cancel submission for Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">CANCELLATION REASON</div>

<div style="font-size: 13px; margin-bottom: 4px; font-weight: bold;">Why are you cancelling this certificate?</div>

<div style="font-size: 13px; margin-left: 8px;">
&#9675; Data issue<br>
&#9675; Incorrect signer<br>
&#9675; Other
</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">NOTE TO ORGANISATION</div>

<div style="font-size: 13px; margin-bottom: 4px; font-weight: bold;">Note to the organisation</div>
<div style="font-size: 12px; color: #666; margin-bottom: 4px;">Explain why the certificate is being cancelled and what the organisation needs to do next.</div>

<div style="border: 1px solid #999; padding: 8px; min-height: 60px; font-size: 13px; color: #999; background: #fafafa;">
Free text, max 1,000 characters
</div>

<div style="margin: 16px 0; font-size: 13px;">
&#9888; <strong>Warning:</strong> Cancelling this submission will send a notification to the organisation explaining the reason.
</div>

<span style="border: 2px solid #333; padding: 4px 12px; font-size: 13px; font-weight: bold; background: #f5f5f5;">Cancel submission</span>
&nbsp;&nbsp;
<span style="font-size: 13px;"><u>Back</u></span>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 4 — Certificate details (Cancelled)</div>
<div style="padding: 16px;">

<div style="background: #333; color: #fff; padding: 12px 16px; margin-bottom: 16px; font-size: 15px; font-weight: bold;">
Submission cancelled. A cancellation email has been sent to Hildon Limited with the reason and your note. <u>View the email</u>
</div>

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">CANCELLATION REASON</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Reason</td><td style="padding: 4px 0;">Data issue</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Note to organisation</td><td style="padding: 4px 0;">Missing Q4 data for plastic materials</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Cancelled by</td><td style="padding: 4px 0;">Jane Smith</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Action date</td><td style="padding: 4px 0;">20 January 2027</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Obligation status</td><td style="padding: 4px 0;">[Not met]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Submission status</td><td style="padding: 4px 0;">[Submitted] 15 January 2027</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Type</td><td style="padding: 4px 0;">Direct producer</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Organisation ID</td><td style="padding: 4px 0;">100382</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Company number</td><td style="padding: 4px 0;">01866557 (link to Companies House)</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Approved person</td><td style="padding: 4px 0;">Avi Sklut, Director</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Email address</td><td style="padding: 4px 0;">a.sklut@hildon.co.uk</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Phone number</td><td style="padding: 4px 0;">0113 879 6386</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Declaration signed by</td><td style="padding: 4px 0;">Avi Sklut</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Registration file</td><td style="padding: 4px 0;">registration_file.csv (link)</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Actioned by</td><td style="padding: 4px 0;">Jane Smith</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Action date</td><td style="padding: 4px 0;">20 January 2027</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">DECLARATION</div>

<div style="background: #f8f8f8; border-left: 4px solid #bbb; padding: 8px 12px; margin: 8px 0; font-size: 13px;">
"Avi Sklut declared that Hildon Limited has <strong>not met</strong> its recycling obligations for the 2026 compliance year. Signed 15 January 2027 at 14:32."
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
<td style="padding: 4px 8px; text-align: right;">800</td>
<td style="padding: 4px 8px; text-align: right;">400</td>
<td style="padding: 4px 8px;">[Not met]</td>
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
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,070</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">600</td>
<td style="padding: 4px 8px; font-weight: bold;">[Not met]</td>
</tr>
</table>

<div style="font-size: 12px; color: #888; margin-top: 4px;">Up to 6 materials: Aluminium, Glass, Paper/Card, Plastic, Steel, Wood</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">ACTIONS</div>

<div style="font-size: 13px;">No action buttons. &nbsp; <u>View the email sent to Hildon Limited</u></div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 5 — Cancellation email preview</div>
<div style="padding: 16px;">

<div style="margin: 8px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">EMAIL HEADER</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 2px 0; width: 80px; color: #555; font-weight: bold;">From</td><td style="padding: 2px 0;">Extended Producer Responsibility for Packaging (pEPR)</td></tr>
<tr><td style="padding: 2px 0; color: #555; font-weight: bold;">To</td><td style="padding: 2px 0;">a.sklut@hildon.co.uk</td></tr>
<tr><td style="padding: 2px 0; color: #555; font-weight: bold;">Subject</td><td style="padding: 2px 0;">Your certificate of compliance submission has been cancelled</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">EMAIL BODY</div>

<div style="font-size: 13px; line-height: 1.6;">
Dear Avi Sklut,<br><br>
Your certificate of compliance for <strong>Hildon Limited</strong> (100382) for the 2026 compliance year has been cancelled by your regulator.<br><br>
<strong>Reason for cancellation:</strong> Data issue<br><br>
<strong>Note from your regulator:</strong> Missing Q4 data for plastic materials<br><br>
<strong>What you need to do:</strong> Review the reason for cancellation and resubmit your certificate of compliance before the deadline of <strong>31 January 2027</strong>.<br><br>
Sign-in link to pEPR service to resubmit<br>
If you have any questions, contact your regulator.
</div>

<div style="font-size: 12px; color: #888; margin-top: 8px;">
Footer: "Sent by GOV.UK Notify on behalf of the Environment Agency"
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 6 — Certificate details (Resubmission)</div>
<div style="padding: 16px;">

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">PREVIOUS CANCELLATION</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Reason</td><td style="padding: 4px 0;">Data issue</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Note to organisation</td><td style="padding: 4px 0;">Missing Q4 data for plastic materials</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Cancelled by</td><td style="padding: 4px 0;">Jane Smith</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Date</td><td style="padding: 4px 0;">20 January 2027</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Task status</td><td style="padding: 4px 0;">[Awaiting review] [Resubmission] (purple)</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Obligation status</td><td style="padding: 4px 0;">[Met]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Submission status</td><td style="padding: 4px 0;">[Submitted] 28 January 2027</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Type</td><td style="padding: 4px 0;">Direct producer</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Organisation ID</td><td style="padding: 4px 0;">100382</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Company number</td><td style="padding: 4px 0;">01866557 (link to Companies House)</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Approved person</td><td style="padding: 4px 0;">Avi Sklut, Director</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Email address</td><td style="padding: 4px 0;">a.sklut@hildon.co.uk</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Phone number</td><td style="padding: 4px 0;">0113 879 6386</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Declaration signed by</td><td style="padding: 4px 0;">Avi Sklut</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Registration file</td><td style="padding: 4px 0;">registration_file.csv (link)</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">DECLARATION</div>

<div style="background: #f8f8f8; border-left: 4px solid #bbb; padding: 8px 12px; margin: 8px 0; font-size: 13px;">
"Avi Sklut declared that Hildon Limited has <strong>met</strong> its recycling obligations for the 2026 compliance year. Signed 28 January 2027 at 09:15."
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
<td style="padding: 4px 8px; text-align: right;">800</td>
<td style="padding: 4px 8px; text-align: right;">0</td>
<td style="padding: 4px 8px;">[Met]</td>
</tr>
<tr style="border-bottom: 2px solid #333;">
<td style="padding: 4px 8px; font-weight: bold;">Totals</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,670</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,670</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">0</td>
<td style="padding: 4px 8px; font-weight: bold;">[Met]</td>
</tr>
</table>

<div style="font-size: 12px; color: #888; margin-top: 4px;">Up to 6 materials: Aluminium, Glass, Paper/Card, Plastic, Steel, Wood</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">ACTIONS (sticky panel)</div>

<span style="border: 2px solid #333; padding: 4px 12px; font-size: 13px; font-weight: bold;">Accept certificate</span>
&nbsp;
<span style="border: 2px solid #333; padding: 4px 12px; font-size: 13px; font-weight: bold; background: #f5f5f5;">Cancel submission</span>

</div>
</div>
