# Flow: Monitor organisations that have not submitted

Scenario: **Before 31 January deadline**. Regulators track organisations that haven't yet submitted their certificate or statement of compliance and monitor their obligation progress.

```mermaid
flowchart LR
    A[Certificate list] --> B[Certificate details]
    B --> A
```

---

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 1 — Certificate list (Not submitted tab)</div>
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
<span style="color: #666;">Submitted (35)</span> &nbsp;&nbsp;
<span style="border-bottom: 2px solid #333; padding-bottom: 4px; font-weight: bold;">Not submitted (295)</span> &nbsp;&nbsp;
<span style="color: #666;">Completed (12)</span>
</div>

<div style="font-size: 13px; margin-bottom: 8px;">295 organisations have not yet submitted. &nbsp; <span style="background: #fff; color: #333; padding: 8px 20px; font-size: 14px; font-weight: bold; border: 2px solid #333;">Export list (CSV)</span></div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 6px 8px;">Organisation</th>
<th style="padding: 6px 8px;">Type</th>
<th style="padding: 6px 8px;">Status</th>
<th style="padding: 6px 8px;">Obligations met</th>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Green Waste Solutions</u><br><span style="color: #888; font-size: 12px;">400291</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[0%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Thames Valley Recycling Ltd</u><br><span style="color: #888; font-size: 12px;">400134</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[0%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Pennine Packaging Group</u><br><span style="color: #888; font-size: 12px;">400387</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[12%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>BritPack Holdings</u><br><span style="color: #888; font-size: 12px;">400558</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[42%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Caledonia Consumer Goods</u><br><span style="color: #888; font-size: 12px;">400463</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[55%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Northfield Compliance Services</u><br><span style="color: #888; font-size: 12px;">400621</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[68%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Meridian Packaging Co</u><br><span style="color: #888; font-size: 12px;">400712</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[76%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Harwich Port Logistics</u><br><span style="color: #888; font-size: 12px;">400805</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[84%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Summit Environmental Compliance</u><br><span style="color: #888; font-size: 12px;">400949</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[91%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Blackwood & Sons Distributors</u><br><span style="color: #888; font-size: 12px;">401082</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Not submitted]</td>
<td style="padding: 6px 8px;">[100%]</td>
</tr>
<tr><td colspan="4" style="padding: 6px 8px; color: #888; font-size: 12px;">Sorted by obligations met %, lowest first</td></tr>
</table>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 2 — Certificate details (Monitoring state)</div>
<div style="padding: 16px;">

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Green Waste Solutions**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Obligation status</td><td style="padding: 4px 0;">[Not met]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Submission status</td><td style="padding: 4px 0;">[Not submitted]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Type</td><td style="padding: 4px 0;">Direct producer</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Organisation ID</td><td style="padding: 4px 0;">400291</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Company number</td><td style="padding: 4px 0;">08123456 (link to Companies House)</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Approved person</td><td style="padding: 4px 0;">Sarah Chen, Operations Director</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Email address</td><td style="padding: 4px 0;">s.chen@greenwaste.co.uk</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Phone number</td><td style="padding: 4px 0;">020 7946 0958</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Registration file</td><td style="padding: 4px 0;">registration_file.csv (link)</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">MATERIAL OBLIGATIONS (progress towards compliance)</div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 4px 8px;">Material</th>
<th style="padding: 4px 8px; text-align: right;">Obligation (t)</th>
<th style="padding: 4px 8px; text-align: right;">Acquired (t)</th>
<th style="padding: 4px 8px; text-align: right;">Outstanding (t)</th>
<th style="padding: 4px 8px;">Status</th>
</tr>
<tr style="border-bottom: 1px solid #ddd;">
<td style="padding: 4px 8px;">Paper/Card</td>
<td style="padding: 4px 8px; text-align: right;">1,500</td>
<td style="padding: 4px 8px; text-align: right;">0</td>
<td style="padding: 4px 8px; text-align: right;">1,500</td>
<td style="padding: 4px 8px;">[Not met]</td>
</tr>
<tr style="border-bottom: 1px solid #ddd;">
<td style="padding: 4px 8px;">Plastic</td>
<td style="padding: 4px 8px; text-align: right;">900</td>
<td style="padding: 4px 8px; text-align: right;">0</td>
<td style="padding: 4px 8px; text-align: right;">900</td>
<td style="padding: 4px 8px;">[Not met]</td>
</tr>
<tr style="border-bottom: 2px solid #333;">
<td style="padding: 4px 8px; font-weight: bold;">Totals</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,400</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">0</td>
<td style="padding: 4px 8px; text-align: right; font-weight: bold;">2,400</td>
<td style="padding: 4px 8px; font-weight: bold;">[Not met]</td>
</tr>
</table>

</div>
</div>
