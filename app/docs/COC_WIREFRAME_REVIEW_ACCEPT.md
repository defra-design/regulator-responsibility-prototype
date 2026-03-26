# Flow: Review and accept a certificate

Scenario: **Before 31 January deadline**. A regulator reviews a submitted certificate or statement of compliance and accepts it.

```mermaid
flowchart LR
    A[Certificate list] --> B[Certificate details]
    B --> C[Accept confirmation]
    C --> D[Details + success]
    D -.-> E[Email preview]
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

<div style="font-size: 13px; margin-bottom: 8px;">35 submissions awaiting review. &nbsp; <span style="background: #fff; color: #333; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Export list (CSV)</span></div>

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
<td style="padding: 6px 8px;"><u>Britvic Soft Drinks Ltd</u><br><span style="color: #888; font-size: 12px;">104291</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">12 December 2026</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Ecosurety Compliance</u><br><span style="color: #888; font-size: 12px;">200417</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not met · 91%]</td>
<td style="padding: 6px 8px;">19 December 2026</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Reckitt Benckiser Group plc</u><br><span style="color: #888; font-size: 12px;">108756</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not met · 78%]</td>
<td style="padding: 6px 8px;">5 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Valpak Limited</u><br><span style="color: #888; font-size: 12px;">200583</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">9 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Veolia Compliance</u> <span style="background: #eee; padding: 1px 4px; font-size: 11px;">RESUBMISSION</span><br><span style="color: #888; font-size: 12px;">200194</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not met · 85%]</td>
<td style="padding: 6px 8px;">15 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Warburtons Ltd</u><br><span style="color: #888; font-size: 12px;">115902</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">20 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Comply Direct Services</u><br><span style="color: #888; font-size: 12px;">200846</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not met · 63%]</td>
<td style="padding: 6px 8px;">24 January 2027</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Morrisons Supermarkets Ltd</u><br><span style="color: #888; font-size: 12px;">110347</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Met]</td>
<td style="padding: 6px 8px;">27 January 2027</td>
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
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 2 — Certificate details (Pending)</div>
<div style="padding: 16px;">

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Task status</td><td style="padding: 4px 0;">[Awaiting review]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Obligation status</td><td style="padding: 4px 0;">[Met]</td></tr>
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

<span style="background: #fff; color: #333; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Accept certificate</span>
&nbsp;
<span style="background: #fff; color: #333; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Cancel submission</span>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 3 — Accept confirmation</div>
<div style="padding: 16px;">

**Are you sure you want to accept this certificate for Hildon Limited?**

<div style="margin-top: 12px;">
<span style="background: #fff; color: #333; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Accept certificate</span>
&nbsp;&nbsp;
<span style="font-size: 13px;"><u>Cancel</u></span>
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 4 — Certificate details (Accepted)</div>
<div style="padding: 16px;">

<div style="background: #333; color: #fff; padding: 12px 16px; font-size: 15px; font-weight: bold;">Certificate accepted</div>

<div style="color: #666; font-size: 13px; margin-top: 12px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Task status</td><td style="padding: 4px 0;">[Complete]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Obligation status</td><td style="padding: 4px 0;">[Met]</td></tr>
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
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Action date</td><td style="padding: 4px 0;">25 March 2026</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">DECLARATION</div>

<div style="background: #f8f8f8; border-left: 4px solid #bbb; padding: 8px 12px; margin: 8px 0; font-size: 13px;">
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

<span style="background: #fff; color: #333; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Cancel submission</span>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 5 — Acceptance email preview</div>
<div style="padding: 16px;">

<div style="margin: 8px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">EMAIL HEADER</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 2px 0; width: 80px; color: #555; font-weight: bold;">From</td><td style="padding: 2px 0;">Extended Producer Responsibility for Packaging (pEPR)</td></tr>
<tr><td style="padding: 2px 0; color: #555; font-weight: bold;">To</td><td style="padding: 2px 0;">a.sklut@hildon.co.uk</td></tr>
<tr><td style="padding: 2px 0; color: #555; font-weight: bold;">Subject</td><td style="padding: 2px 0;">Your certificate of compliance has been accepted</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">EMAIL BODY</div>

<div style="font-size: 13px; line-height: 1.6;">
Dear Avi Sklut,<br><br>
Your certificate of compliance for <strong>Hildon Limited</strong> (100382) for the 2026 compliance year has been accepted by your regulator.<br><br>
Hildon Limited has <strong>met</strong> its recycling obligations. The public register will be updated.
</div>

<div style="font-size: 13px; margin-top: 8px;">
Sign-in link to pEPR service<br>
<span style="color: #888; font-size: 12px;">Footer: "Sent by GOV.UK Notify on behalf of the Environment Agency"</span>
</div>

</div>
</div>
